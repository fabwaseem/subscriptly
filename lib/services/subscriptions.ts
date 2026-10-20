import { prisma } from "../db";
import {
  daysUntilBilling,
  monthlyCostMinor,
  nextBillingFor,
  yearlyCostMinor,
} from "../billing-adapter";
import { parseMoneyToMinor } from "../money";
import type { Prisma } from "../generated/prisma/client";
import type { SubscriptionStatus } from "../generated/prisma/enums";
import type { ChargeInput, SubscriptionInput } from "../validation";
import { logActivity } from "./activity";

/**
 * Subscription service — the single path for subscription reads/mutations.
 * Every query is scoped by userId; ownership is enforced here, never trusted
 * from the client.
 */

const subscriptionInclude = {
  category: true,
  paymentMethod: true,
} satisfies Prisma.SubscriptionInclude;

export type SubscriptionRow = Prisma.SubscriptionGetPayload<{ include: typeof subscriptionInclude }>;

export interface SubscriptionView extends SubscriptionRow {
  nextBillingDate: Date | null;
  daysUntilNextBilling: number | null;
  monthlyMinor: number;
  yearlyMinor: number;
}

const BILLABLE: SubscriptionStatus[] = ["ACTIVE", "TRIAL", "PAUSED"];

export function toSubscriptionView(row: SubscriptionRow, now: Date = new Date()): SubscriptionView {
  const billable = BILLABLE.includes(row.status) && !row.archivedAt;
  return {
    ...row,
    nextBillingDate: billable ? nextBillingFor(row, now) : null,
    daysUntilNextBilling: billable ? daysUntilBilling(row, now) : null,
    monthlyMinor: monthlyCostMinor(row),
    yearlyMinor: yearlyCostMinor(row),
  };
}

export interface ListFilters {
  search?: string;
  status?: SubscriptionStatus | "ALL";
  categoryId?: string;
  includeArchived?: boolean;
  sort?: "nextBilling" | "monthlyDesc" | "monthlyAsc" | "name" | "recent";
}

export async function listSubscriptions(
  userId: string,
  filters: ListFilters = {},
  now: Date = new Date(),
): Promise<SubscriptionView[]> {
  const where: Prisma.SubscriptionWhereInput = {
    userId,
    archivedAt: filters.includeArchived ? undefined : null,
    status: filters.status && filters.status !== "ALL" ? filters.status : undefined,
    categoryId: filters.categoryId || undefined,
  };
  if (filters.search) {
    where.OR = [
      { name: { contains: filters.search, mode: "insensitive" } },
      { provider: { contains: filters.search, mode: "insensitive" } },
      { tags: { has: filters.search } },
    ];
  }
  const rows = await prisma.subscription.findMany({
    where,
    include: subscriptionInclude,
    orderBy: { createdAt: "desc" },
  });

  const views = rows.map((row) => toSubscriptionView(row, now));
  switch (filters.sort ?? "nextBilling") {
    case "name":
      return views.sort((a, b) => a.name.localeCompare(b.name));
    case "monthlyDesc":
      return views.sort((a, b) => b.monthlyMinor - a.monthlyMinor);
    case "monthlyAsc":
      return views.sort((a, b) => a.monthlyMinor - b.monthlyMinor);
    case "recent":
      return views.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
    default:
      return views.sort((a, b) => {
        if (a.nextBillingDate === null) return 1;
        if (b.nextBillingDate === null) return -1;
        return a.nextBillingDate.getTime() - b.nextBillingDate.getTime();
      });
  }
}

export async function getSubscription(userId: string, id: string, now: Date = new Date()) {
  const row = await prisma.subscription.findFirst({
    where: { id, userId },
    include: subscriptionInclude,
  });
  return row ? toSubscriptionView(row, now) : null;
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

function inputToData(input: SubscriptionInput) {
  const amountMinor = parseMoneyToMinor(input.amount, input.currency);
  if (amountMinor === null || amountMinor < 0) {
    throw new Error("Amount is not a valid money value");
  }
  const anchor = new Date(input.billingAnchor);
  if (Number.isNaN(anchor.getTime())) throw new Error("Billing date is invalid");
  return {
    name: input.name,
    provider: input.provider ?? null,
    website: input.website ?? null,
    description: input.description ?? null,
    amountMinor,
    currency: input.currency,
    intervalCount: input.intervalCount,
    intervalUnit: input.intervalUnit,
    billingAnchor: anchor,
    startDate: input.startDate ? new Date(input.startDate) : anchor,
    trialEndsAt: input.trialEndsAt ? new Date(input.trialEndsAt) : null,
    status: input.status,
    notes: input.notes ?? null,
    tags: input.tags,
  };
}

export async function createSubscription(userId: string, input: SubscriptionInput) {
  const data = inputToData(input);
  const categoryId = await assertOwnedCategory(userId, input.categoryId);
  const paymentMethodId = await assertOwnedPaymentMethod(userId, input.paymentMethodId);

  const created = await prisma.subscription.create({
    data: { userId, ...data, categoryId, paymentMethodId },
    include: subscriptionInclude,
  });
  await prisma.priceHistory.create({
    data: {
      userId,
      subscriptionId: created.id,
      amountMinor: created.amountMinor,
      currency: created.currency,
      effectiveAt: created.startDate,
    },
  });
  await logActivity(userId, "subscription.created", "subscription", created.id, { name: created.name });
  return toSubscriptionView(created);
}

export async function updateSubscription(userId: string, id: string, input: SubscriptionInput) {
  const existing = await prisma.subscription.findFirst({ where: { id, userId } });
  if (!existing) throw new Error("Subscription not found");

  const data = inputToData(input);
  const categoryId = await assertOwnedCategory(userId, input.categoryId);
  const paymentMethodId = await assertOwnedPaymentMethod(userId, input.paymentMethodId);

  const updated = await prisma.subscription.update({
    where: { id: existing.id },
    data: { ...data, categoryId, paymentMethodId },
    include: subscriptionInclude,
  });

  if (updated.amountMinor !== existing.amountMinor || updated.currency !== existing.currency) {
    await prisma.priceHistory.create({
      data: {
        userId,
        subscriptionId: id,
        amountMinor: updated.amountMinor,
        currency: updated.currency,
      },
    });
  }
  await logActivity(userId, "subscription.updated", "subscription", id, { name: updated.name });
  return toSubscriptionView(updated);
}

export async function deleteSubscription(userId: string, id: string) {
  const result = await prisma.subscription.deleteMany({ where: { id, userId } });
  if (result.count === 0) throw new Error("Subscription not found");
  await logActivity(userId, "subscription.deleted", "subscription", id);
}

export async function setSubscriptionStatus(userId: string, id: string, status: SubscriptionStatus) {
  const result = await prisma.subscription.updateMany({
    where: { id, userId },
    data: { status },
  });
  if (result.count === 0) throw new Error("Subscription not found");
  await logActivity(userId, `subscription.status.${status.toLowerCase()}`, "subscription", id);
}

export async function setSubscriptionArchived(userId: string, id: string, archived: boolean) {
  const result = await prisma.subscription.updateMany({
    where: { id, userId },
    data: { archivedAt: archived ? new Date() : null },
  });
  if (result.count === 0) throw new Error("Subscription not found");
  await logActivity(userId, archived ? "subscription.archived" : "subscription.restored", "subscription", id);
}

export async function bulkSetStatus(userId: string, ids: string[], status: SubscriptionStatus) {
  const result = await prisma.subscription.updateMany({
    where: { id: { in: ids }, userId },
    data: { status },
  });
  await logActivity(userId, "subscription.bulk_status", "subscription", undefined, {
    count: result.count,
    status,
  });
  return result.count;
}

export async function bulkSetArchived(userId: string, ids: string[], archived: boolean) {
  const result = await prisma.subscription.updateMany({
    where: { id: { in: ids }, userId },
    data: { archivedAt: archived ? new Date() : null },
  });
  await logActivity(userId, "subscription.bulk_archive", "subscription", undefined, {
    count: result.count,
    archived,
  });
  return result.count;
}

export async function duplicateSubscription(userId: string, id: string) {
  const source = await prisma.subscription.findFirst({ where: { id, userId } });
  if (!source) throw new Error("Subscription not found");

  const created = await prisma.subscription.create({
    data: {
      userId,
      name: `${source.name} copy`,
      provider: source.provider,
      website: source.website,
      description: source.description,
      amountMinor: source.amountMinor,
      currency: source.currency,
      intervalCount: source.intervalCount,
      intervalUnit: source.intervalUnit,
      billingAnchor: source.billingAnchor,
      startDate: source.startDate,
      trialEndsAt: source.trialEndsAt,
      status: source.status === "CANCELLED" ? "ACTIVE" : source.status,
      notes: source.notes,
      tags: source.tags,
      categoryId: source.categoryId,
      paymentMethodId: source.paymentMethodId,
    },
    include: subscriptionInclude,
  });
  await prisma.priceHistory.create({
    data: {
      userId,
      subscriptionId: created.id,
      amountMinor: created.amountMinor,
      currency: created.currency,
      effectiveAt: created.startDate,
    },
  });
  await logActivity(userId, "subscription.duplicated", "subscription", created.id, {
    sourceId: id,
    name: created.name,
  });
  return toSubscriptionView(created);
}

export async function recordCharge(userId: string, subscriptionId: string, input: ChargeInput) {
  const sub = await prisma.subscription.findFirst({
    where: { id: subscriptionId, userId },
    select: { id: true, currency: true, name: true },
  });
  if (!sub) throw new Error("Subscription not found");

  const amountMinor = parseMoneyToMinor(input.amount, sub.currency);
  if (amountMinor === null) throw new Error("Amount is not a valid money value");
  const chargedAt = new Date(input.chargedAt);
  if (Number.isNaN(chargedAt.getTime())) throw new Error("Charge date is invalid");

  const charge = await prisma.charge.create({
    data: {
      userId,
      subscriptionId,
      amountMinor,
      currency: sub.currency,
      chargedAt,
      note: input.note ?? null,
    },
  });
  await logActivity(userId, "charge.recorded", "subscription", subscriptionId, {
    name: sub.name,
    amountMinor,
  });
  return charge;
}

export async function listCharges(userId: string, subscriptionId: string, limit = 50) {
  return prisma.charge.findMany({
    where: { userId, subscriptionId },
    orderBy: { chargedAt: "desc" },
    take: limit,
  });
}

export async function listPriceHistory(userId: string, subscriptionId: string, limit = 50) {
  return prisma.priceHistory.findMany({
    where: { userId, subscriptionId },
    orderBy: { effectiveAt: "desc" },
    take: limit,
  });
}
