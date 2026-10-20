import { prisma } from "../db";
import { parseMoneyToMinor } from "../money";
import type { Prisma } from "../generated/prisma/client";
import type { OneTimePaymentInput, SubscriptionInput } from "../validation";
import { logActivity } from "./activity";
import { getPreferences } from "./preferences";
import { createSubscription } from "./subscriptions";

/**
 * One-time payments service — one-off charges (setup fees, domain buys,
 * one-time licenses) kept deliberately apart from subscriptions so renewal
 * math never sees them. The single path for reads/mutations; every query is
 * scoped by userId and ownership of linked rows is asserted here.
 */

const paymentInclude = {
  category: true,
  paymentMethod: true,
} satisfies Prisma.OneTimePaymentInclude;

export type OneTimePaymentRow = Prisma.OneTimePaymentGetPayload<{ include: typeof paymentInclude }>;

export interface ListPaymentFilters {
  /** Calendar month in the user's base-currency reporting sense: "2026-10" (UTC). */
  month?: string;
}

function monthRange(month: string): { gte: Date; lt: Date } | null {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return null;
  const year = Number(match[1]);
  const mon = Number(match[2]);
  if (mon < 1 || mon > 12) return null;
  return {
    gte: new Date(Date.UTC(year, mon - 1, 1)),
    lt: new Date(Date.UTC(year, mon, 1)),
  };
}

export async function listOneTimePayments(
  userId: string,
  filters: ListPaymentFilters = {},
): Promise<OneTimePaymentRow[]> {
  const range = filters.month ? monthRange(filters.month) : null;
  return prisma.oneTimePayment.findMany({
    where: {
      userId,
      paidAt: range ? { gte: range.gte, lt: range.lt } : undefined,
    },
    include: paymentInclude,
    orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
  });
}

export async function getOneTimePayment(userId: string, id: string) {
  return prisma.oneTimePayment.findFirst({
    where: { id, userId },
    include: paymentInclude,
  });
}

async function assertOwnedCategory(userId: string, categoryId: string | null | undefined) {
  if (!categoryId) return null;
  const found = await prisma.category.findFirst({ where: { id: categoryId, userId }, select: { id: true } });
  if (!found) throw new Error("Category not found");
  return found.id;
}

async function assertOwnedPaymentMethod(userId: string, paymentMethodId: string | null | undefined) {
  if (!paymentMethodId) return null;
  const found = await prisma.paymentMethod.findFirst({
    where: { id: paymentMethodId, userId },
    select: { id: true },
  });
  if (!found) throw new Error("Payment method not found");
  return found.id;
}

function inputToData(input: OneTimePaymentInput) {
  const amountMinor = parseMoneyToMinor(input.amount, input.currency);
  if (amountMinor === null || amountMinor < 0) {
    throw new Error("Amount is not a valid money value");
  }
  const paidAt = new Date(input.paidAt);
  if (Number.isNaN(paidAt.getTime())) throw new Error("Payment date is invalid");
  return {
    name: input.name,
    vendor: input.vendor ?? null,
    amountMinor,
    currency: input.currency,
    paidAt,
    notes: input.notes ?? null,
    tags: input.tags,
  };
}

export async function createOneTimePayment(userId: string, input: OneTimePaymentInput) {
  const data = inputToData(input);
  const categoryId = await assertOwnedCategory(userId, input.categoryId);
  const paymentMethodId = await assertOwnedPaymentMethod(userId, input.paymentMethodId);

  const created = await prisma.oneTimePayment.create({
    data: { userId, ...data, categoryId, paymentMethodId },
    include: paymentInclude,
  });
  await logActivity(userId, "payment.created", "one-time-payment", created.id, { name: created.name });
  return created;
}

export async function updateOneTimePayment(userId: string, id: string, input: OneTimePaymentInput) {
  const existing = await prisma.oneTimePayment.findFirst({ where: { id, userId }, select: { id: true } });
  if (!existing) throw new Error("One-time payment not found");

  const data = inputToData(input);
  const categoryId = await assertOwnedCategory(userId, input.categoryId);
  const paymentMethodId = await assertOwnedPaymentMethod(userId, input.paymentMethodId);

  const updated = await prisma.oneTimePayment.update({
    where: { id: existing.id },
    data: { ...data, categoryId, paymentMethodId },
    include: paymentInclude,
  });
  await logActivity(userId, "payment.updated", "one-time-payment", id, { name: updated.name });
  return updated;
}

export async function deleteOneTimePayment(userId: string, id: string) {
  const result = await prisma.oneTimePayment.deleteMany({ where: { id, userId } });
  if (result.count === 0) throw new Error("One-time payment not found");
  await logActivity(userId, "payment.deleted", "one-time-payment", id);
}

/**
 * Convert a one-time payment into a subscription: the subscription is
 * created through the standard create path (price history + activity
 * exactly like a manual create), then the payment is deleted — a
 * conversion, not a copy, so nothing is ever double-counted. If creating
 * the subscription fails, the payment stays untouched.
 */
export async function convertOneTimePaymentToSubscription(
  userId: string,
  paymentId: string,
  input: SubscriptionInput,
) {
  const payment = await getOneTimePayment(userId, paymentId);
  if (!payment) throw new Error("One-time payment not found");
  const subscription = await createSubscription(userId, input);
  await deleteOneTimePayment(userId, paymentId);
  return subscription;
}

export interface OneTimePaymentSummary {
  /** The user's preferred (base) currency — totals below are in this one only. */
  currency: string;
  thisMonthMinor: number;
  allTimeMinor: number;
  thisMonthCount: number;
  allTimeCount: number;
  /** Other currencies present, reported separately and never summed in. */
  otherCurrencies: { currency: string; thisMonthMinor: number; allTimeMinor: number }[];
}

/**
 * Totals in the user's base currency only. Payments recorded in other
 * currencies are listed apart — the app has no FX rates and never invents
 * them (same rule as the dashboard service).
 */
export async function getOneTimePaymentSummary(
  userId: string,
  now: Date = new Date(),
): Promise<OneTimePaymentSummary> {
  const prefs = await getPreferences(userId);
  const currency = prefs.currency;
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  const rows = await prisma.oneTimePayment.findMany({
    where: { userId },
    select: { amountMinor: true, currency: true, paidAt: true },
  });

  const summary: OneTimePaymentSummary = {
    currency,
    thisMonthMinor: 0,
    allTimeMinor: 0,
    thisMonthCount: 0,
    allTimeCount: 0,
    otherCurrencies: [],
  };
  const others = new Map<string, { currency: string; thisMonthMinor: number; allTimeMinor: number }>();
  for (const row of rows) {
    const inMonth = row.paidAt >= monthStart && row.paidAt < nextMonth;
    if (row.currency === currency) {
      summary.allTimeMinor += row.amountMinor;
      summary.allTimeCount += 1;
      if (inMonth) {
        summary.thisMonthMinor += row.amountMinor;
        summary.thisMonthCount += 1;
      }
    } else {
      const entry = others.get(row.currency) ?? {
        currency: row.currency,
        thisMonthMinor: 0,
        allTimeMinor: 0,
      };
      entry.allTimeMinor += row.amountMinor;
      if (inMonth) entry.thisMonthMinor += row.amountMinor;
      others.set(row.currency, entry);
    }
  }
  summary.otherCurrencies = [...others.values()].sort((a, b) => a.currency.localeCompare(b.currency));
  return summary;
}
