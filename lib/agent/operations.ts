import { z } from "zod";
import { minorToDecimalString } from "../money";
import {
  categoryInputSchema,
  intervalUnitSchema,
  oneTimePaymentInputSchema,
  paymentMethodInputSchema,
  subscriptionInputSchema,
  subscriptionStatusSchema,
  type OneTimePaymentInput,
  type SubscriptionInput,
} from "../validation";
import { listCategories, createCategory } from "../services/categories";
import { getDashboardData } from "../services/dashboard";
import {
  createOneTimePayment,
  deleteOneTimePayment,
  getOneTimePayment,
  listOneTimePayments,
  updateOneTimePayment,
} from "../services/one-time-payments";
import { listPaymentMethods, createPaymentMethod } from "../services/payment-methods";
import {
  createSubscription,
  deleteSubscription,
  getSubscription,
  listSubscriptions,
  setSubscriptionArchived,
  setSubscriptionStatus,
  updateSubscription,
} from "../services/subscriptions";
import type { AgentContext } from "./context";
import {
  serializeCategory,
  serializeDashboardSummary,
  serializeOneTimePayment,
  serializePaymentMethod,
  serializeSubscription,
} from "./serialize";

/**
 * Agent operations — the single implementation behind both the MCP tools
 * and the REST endpoints. Each operation validates its input, resolves
 * friendly references (category / payment-method names) to ids, then calls
 * the app's existing services with the API key's userId. No billing or
 * money logic lives here; the services own all of that.
 */

export class AgentNotFoundError extends Error {}

const nullableText = (max: number) => z.string().trim().max(max).optional().nullable();

const amountField = z.union([
  z.string().trim().min(1),
  z.number().finite().nonnegative(),
]);

/** Agent-friendly subscription fields (no zod defaults — ops apply them). */
export const agentSubscriptionFields = {
  name: z.string().trim().min(1).max(120),
  amount: amountField,
  currency: z.string().trim().length(3),
  intervalCount: z.number().int().min(1).max(365),
  intervalUnit: intervalUnitSchema,
  /** A known billing date (ISO, e.g. "2026-11-01"); the recurrence anchor. */
  nextBillingDate: z.string().min(1),
  startDate: z.string().optional().nullable(),
  trialEndsAt: z.string().optional().nullable(),
  status: subscriptionStatusSchema,
  provider: nullableText(120),
  website: nullableText(300),
  description: nullableText(2000),
  notes: nullableText(2000),
  tags: z.array(z.string().trim().min(1).max(40)).max(12),
  categoryId: z.string().optional().nullable(),
  categoryName: z.string().trim().min(1).max(60).optional().nullable(),
  paymentMethodId: z.string().optional().nullable(),
  paymentMethodName: z.string().trim().min(1).max(80).optional().nullable(),
};

export const agentCreateSubscriptionSchema = z.object({
  name: agentSubscriptionFields.name,
  amount: agentSubscriptionFields.amount,
  currency: agentSubscriptionFields.currency.optional(),
  intervalCount: agentSubscriptionFields.intervalCount.optional(),
  intervalUnit: agentSubscriptionFields.intervalUnit.optional(),
  nextBillingDate: agentSubscriptionFields.nextBillingDate.optional(),
  startDate: agentSubscriptionFields.startDate,
  trialEndsAt: agentSubscriptionFields.trialEndsAt,
  status: agentSubscriptionFields.status.optional(),
  provider: agentSubscriptionFields.provider,
  website: agentSubscriptionFields.website,
  description: agentSubscriptionFields.description,
  notes: agentSubscriptionFields.notes,
  tags: agentSubscriptionFields.tags.optional(),
  categoryId: agentSubscriptionFields.categoryId,
  categoryName: agentSubscriptionFields.categoryName,
  paymentMethodId: agentSubscriptionFields.paymentMethodId,
  paymentMethodName: agentSubscriptionFields.paymentMethodName,
});

export const agentUpdateSubscriptionSchema = z.object({
  name: agentSubscriptionFields.name.optional(),
  amount: agentSubscriptionFields.amount.optional(),
  currency: agentSubscriptionFields.currency.optional(),
  intervalCount: agentSubscriptionFields.intervalCount.optional(),
  intervalUnit: agentSubscriptionFields.intervalUnit.optional(),
  nextBillingDate: agentSubscriptionFields.nextBillingDate.optional(),
  startDate: agentSubscriptionFields.startDate,
  trialEndsAt: agentSubscriptionFields.trialEndsAt,
  status: agentSubscriptionFields.status.optional(),
  provider: agentSubscriptionFields.provider,
  website: agentSubscriptionFields.website,
  description: agentSubscriptionFields.description,
  notes: agentSubscriptionFields.notes,
  tags: agentSubscriptionFields.tags.optional(),
  categoryId: agentSubscriptionFields.categoryId,
  categoryName: agentSubscriptionFields.categoryName,
  paymentMethodId: agentSubscriptionFields.paymentMethodId,
  paymentMethodName: agentSubscriptionFields.paymentMethodName,
});

type AgentSubscriptionPatch = z.infer<typeof agentUpdateSubscriptionSchema>;

function amountToString(amount: string | number): string {
  return typeof amount === "number" ? String(amount) : amount;
}

async function resolveCategoryId(
  userId: string,
  patch: Pick<AgentSubscriptionPatch, "categoryId" | "categoryName">,
): Promise<string | null | undefined> {
  if (patch.categoryId !== undefined) return patch.categoryId;
  if (patch.categoryName) {
    const categories = await listCategories(userId);
    const match = categories.find(
      (c) => c.name.toLowerCase() === patch.categoryName!.toLowerCase(),
    );
    if (!match) {
      throw new Error(
        `Category "${patch.categoryName}" not found. Call list_categories to see the available categories.`,
      );
    }
    return match.id;
  }
  return undefined;
}

async function resolvePaymentMethodId(
  userId: string,
  patch: Pick<AgentSubscriptionPatch, "paymentMethodId" | "paymentMethodName">,
): Promise<string | null | undefined> {
  if (patch.paymentMethodId !== undefined) return patch.paymentMethodId;
  if (patch.paymentMethodName) {
    const methods = await listPaymentMethods(userId);
    const match = methods.find(
      (m) => m.name.toLowerCase() === patch.paymentMethodName!.toLowerCase(),
    );
    if (!match) {
      throw new Error(
        `Payment method "${patch.paymentMethodName}" not found. Call list_payment_methods to see the available payment methods.`,
      );
    }
    return match.id;
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Subscriptions
// ---------------------------------------------------------------------------

export const listSubscriptionsArgsSchema = z.object({
  search: z.string().trim().max(200).optional(),
  status: z.enum(["ACTIVE", "TRIAL", "PAUSED", "CANCELLED", "EXPIRED", "ALL"]).optional(),
  includeArchived: z.boolean().optional(),
});

export async function listSubscriptionsOp(
  ctx: AgentContext,
  rawArgs: unknown,
) {
  const args = listSubscriptionsArgsSchema.parse(rawArgs ?? {});
  const views = await listSubscriptions(ctx.userId, {
    search: args.search,
    status: args.status ?? "ALL",
    includeArchived: args.includeArchived ?? false,
  });
  return { subscriptions: views.map(serializeSubscription), count: views.length };
}

export async function getSubscriptionOp(ctx: AgentContext, rawArgs: unknown) {
  const { id } = z.object({ id: z.string().min(1) }).parse(rawArgs);
  const view = await getSubscription(ctx.userId, id);
  if (!view) throw new AgentNotFoundError("Subscription not found");
  return { subscription: serializeSubscription(view) };
}

export async function createSubscriptionOp(ctx: AgentContext, rawArgs: unknown) {
  const args = agentCreateSubscriptionSchema.parse(rawArgs);
  const categoryId = await resolveCategoryId(ctx.userId, args);
  const paymentMethodId = await resolvePaymentMethodId(ctx.userId, args);
  const input: SubscriptionInput = subscriptionInputSchema.parse({
    name: args.name,
    amount: amountToString(args.amount),
    currency: (args.currency ?? "USD").toUpperCase(),
    intervalCount: args.intervalCount ?? 1,
    intervalUnit: args.intervalUnit ?? "MONTH",
    billingAnchor: args.nextBillingDate ?? new Date().toISOString().slice(0, 10),
    startDate: args.startDate ?? null,
    trialEndsAt: args.trialEndsAt ?? null,
    status: args.status ?? "ACTIVE",
    provider: args.provider ?? null,
    website: args.website ?? null,
    description: args.description ?? null,
    notes: args.notes ?? null,
    tags: args.tags ?? [],
    categoryId: categoryId ?? null,
    paymentMethodId: paymentMethodId ?? null,
  });
  const created = await createSubscription(ctx.userId, input);
  return { subscription: serializeSubscription(created) };
}

export async function updateSubscriptionOp(ctx: AgentContext, rawArgs: unknown) {
  const raw = (rawArgs ?? {}) as Record<string, unknown>;
  const { id } = z.object({ id: z.string().min(1) }).parse(raw);
  const patch: AgentSubscriptionPatch = agentUpdateSubscriptionSchema.parse(raw);

  const existing = await getSubscription(ctx.userId, id);
  if (!existing) throw new AgentNotFoundError("Subscription not found");

  const categoryId = await resolveCategoryId(ctx.userId, patch);
  const paymentMethodId = await resolvePaymentMethodId(ctx.userId, patch);

  const merged: Record<string, unknown> = {
    name: existing.name,
    provider: existing.provider,
    website: existing.website,
    description: existing.description,
    amount: minorToDecimalString(existing.amountMinor, existing.currency),
    currency: existing.currency,
    intervalCount: existing.intervalCount,
    intervalUnit: existing.intervalUnit,
    billingAnchor: existing.billingAnchor.toISOString(),
    startDate: existing.startDate.toISOString(),
    trialEndsAt: existing.trialEndsAt ? existing.trialEndsAt.toISOString() : null,
    status: existing.status,
    notes: existing.notes,
    tags: existing.tags,
    categoryId: existing.categoryId,
    paymentMethodId: existing.paymentMethodId,
  };

  if (patch.name !== undefined) merged.name = patch.name;
  if (patch.amount !== undefined) merged.amount = amountToString(patch.amount);
  if (patch.currency !== undefined) merged.currency = patch.currency.toUpperCase();
  if (patch.intervalCount !== undefined) merged.intervalCount = patch.intervalCount;
  if (patch.intervalUnit !== undefined) merged.intervalUnit = patch.intervalUnit;
  if (patch.nextBillingDate !== undefined) merged.billingAnchor = patch.nextBillingDate;
  if (patch.startDate !== undefined) merged.startDate = patch.startDate;
  if (patch.trialEndsAt !== undefined) merged.trialEndsAt = patch.trialEndsAt;
  if (patch.status !== undefined) merged.status = patch.status;
  if (patch.provider !== undefined) merged.provider = patch.provider;
  if (patch.website !== undefined) merged.website = patch.website;
  if (patch.description !== undefined) merged.description = patch.description;
  if (patch.notes !== undefined) merged.notes = patch.notes;
  if (patch.tags !== undefined) merged.tags = patch.tags;
  if (categoryId !== undefined) merged.categoryId = categoryId;
  if (paymentMethodId !== undefined) merged.paymentMethodId = paymentMethodId;

  const input = subscriptionInputSchema.parse(merged);
  const updated = await updateSubscription(ctx.userId, id, input);
  return { subscription: serializeSubscription(updated) };
}

export async function archiveSubscriptionOp(ctx: AgentContext, rawArgs: unknown) {
  const { id, archived } = z
    .object({ id: z.string().min(1), archived: z.boolean().optional() })
    .parse(rawArgs);
  const existing = await getSubscription(ctx.userId, id);
  if (!existing) throw new AgentNotFoundError("Subscription not found");
  await setSubscriptionArchived(ctx.userId, id, archived ?? true);
  const view = await getSubscription(ctx.userId, id);
  return { subscription: view ? serializeSubscription(view) : null, archived: archived ?? true };
}

export async function cancelSubscriptionOp(ctx: AgentContext, rawArgs: unknown) {
  const { id } = z.object({ id: z.string().min(1) }).parse(rawArgs);
  const existing = await getSubscription(ctx.userId, id);
  if (!existing) throw new AgentNotFoundError("Subscription not found");
  await setSubscriptionStatus(ctx.userId, id, "CANCELLED");
  const view = await getSubscription(ctx.userId, id);
  return { subscription: view ? serializeSubscription(view) : null, status: "CANCELLED" as const };
}

export async function deleteSubscriptionOp(ctx: AgentContext, rawArgs: unknown) {
  const { id } = z.object({ id: z.string().min(1) }).parse(rawArgs);
  try {
    await deleteSubscription(ctx.userId, id);
  } catch (error) {
    if (error instanceof Error && /not found/i.test(error.message)) {
      throw new AgentNotFoundError("Subscription not found");
    }
    throw error;
  }
  return { deleted: true, id };
}

// ---------------------------------------------------------------------------
// Categories & payment methods
// ---------------------------------------------------------------------------

export async function listCategoriesOp(ctx: AgentContext) {
  const rows = await listCategories(ctx.userId);
  return { categories: rows.map(serializeCategory), count: rows.length };
}

export async function createCategoryOp(ctx: AgentContext, rawArgs: unknown) {
  const input = categoryInputSchema.parse(rawArgs);
  try {
    const created = await createCategory(ctx.userId, input);
    return { category: serializeCategory(created) };
  } catch (error) {
    // The (userId, name) unique index makes duplicates a client error (P2002).
    const code = (error as { code?: unknown } | null)?.code;
    if (code === "P2002") {
      throw new Error(`A category named "${input.name}" already exists.`);
    }
    throw error;
  }
}

export async function listPaymentMethodsOp(ctx: AgentContext) {
  const rows = await listPaymentMethods(ctx.userId);
  return { paymentMethods: rows.map(serializePaymentMethod), count: rows.length };
}

/**
 * Transform-free mirror of the app's paymentMethodInputSchema — the app
 * schema's `.transform()` fields cannot be represented in JSON Schema,
 * which the MCP protocol requires. The op still validates through the
 * app's own schema before calling the service.
 */
export const agentCreatePaymentMethodSchema = z.object({
  name: z.string().trim().min(1).max(80),
  type: z.enum(["CARD", "BANK", "PAYPAL", "OTHER"]).optional(),
  brand: z.string().trim().max(40).optional().nullable(),
  last4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Last 4 must be exactly 4 digits")
    .optional()
    .nullable(),
  expiryMonth: z.number().int().min(1).max(12).optional().nullable(),
  expiryYear: z.number().int().min(2024).max(2100).optional().nullable(),
  isDefault: z.boolean().optional(),
});

export async function createPaymentMethodOp(ctx: AgentContext, rawArgs: unknown) {
  const args = agentCreatePaymentMethodSchema.parse(rawArgs);
  const input = paymentMethodInputSchema.parse({
    name: args.name,
    type: args.type ?? "CARD",
    brand: args.brand ?? null,
    last4: args.last4 ?? null,
    expiryMonth: args.expiryMonth ?? null,
    expiryYear: args.expiryYear ?? null,
    isDefault: args.isDefault ?? false,
  });
  const created = await createPaymentMethod(ctx.userId, input);
  return { paymentMethod: serializePaymentMethod(created) };
}

// ---------------------------------------------------------------------------
// One-time payments
// ---------------------------------------------------------------------------

/** Agent-friendly one-time payment fields (no zod defaults — ops apply them). */
export const agentOneTimePaymentFields = {
  name: z.string().trim().min(1).max(120),
  amount: amountField,
  currency: z.string().trim().length(3),
  /** ISO date the payment was made, e.g. "2026-10-17". */
  paidAt: z.string().min(1),
  vendor: nullableText(120),
  notes: nullableText(2000),
  tags: z.array(z.string().trim().min(1).max(40)).max(12),
  categoryId: z.string().optional().nullable(),
  categoryName: z.string().trim().min(1).max(60).optional().nullable(),
  paymentMethodId: z.string().optional().nullable(),
  paymentMethodName: z.string().trim().min(1).max(80).optional().nullable(),
};

export const agentCreateOneTimePaymentSchema = z.object({
  name: agentOneTimePaymentFields.name,
  amount: agentOneTimePaymentFields.amount,
  currency: agentOneTimePaymentFields.currency.optional(),
  paidAt: agentOneTimePaymentFields.paidAt.optional(),
  vendor: agentOneTimePaymentFields.vendor,
  notes: agentOneTimePaymentFields.notes,
  tags: agentOneTimePaymentFields.tags.optional(),
  categoryId: agentOneTimePaymentFields.categoryId,
  categoryName: agentOneTimePaymentFields.categoryName,
  paymentMethodId: agentOneTimePaymentFields.paymentMethodId,
  paymentMethodName: agentOneTimePaymentFields.paymentMethodName,
});

export const agentUpdateOneTimePaymentSchema = z.object({
  name: agentOneTimePaymentFields.name.optional(),
  amount: agentOneTimePaymentFields.amount.optional(),
  currency: agentOneTimePaymentFields.currency.optional(),
  paidAt: agentOneTimePaymentFields.paidAt.optional(),
  vendor: agentOneTimePaymentFields.vendor,
  notes: agentOneTimePaymentFields.notes,
  tags: agentOneTimePaymentFields.tags.optional(),
  categoryId: agentOneTimePaymentFields.categoryId,
  categoryName: agentOneTimePaymentFields.categoryName,
  paymentMethodId: agentOneTimePaymentFields.paymentMethodId,
  paymentMethodName: agentOneTimePaymentFields.paymentMethodName,
});

type AgentOneTimePaymentPatch = z.infer<typeof agentUpdateOneTimePaymentSchema>;

export const listOneTimePaymentsArgsSchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Month must look like 2026-10")
    .optional(),
});

export async function listOneTimePaymentsOp(ctx: AgentContext, rawArgs: unknown) {
  const args = listOneTimePaymentsArgsSchema.parse(rawArgs ?? {});
  const rows = await listOneTimePayments(ctx.userId, { month: args.month });
  return { payments: rows.map(serializeOneTimePayment), count: rows.length };
}

export async function createOneTimePaymentOp(ctx: AgentContext, rawArgs: unknown) {
  const args = agentCreateOneTimePaymentSchema.parse(rawArgs);
  const categoryId = await resolveCategoryId(ctx.userId, args);
  const paymentMethodId = await resolvePaymentMethodId(ctx.userId, args);
  const input: OneTimePaymentInput = oneTimePaymentInputSchema.parse({
    name: args.name,
    amount: amountToString(args.amount),
    currency: (args.currency ?? "USD").toUpperCase(),
    paidAt: args.paidAt ?? new Date().toISOString().slice(0, 10),
    vendor: args.vendor ?? null,
    notes: args.notes ?? null,
    tags: args.tags ?? [],
    categoryId: categoryId ?? null,
    paymentMethodId: paymentMethodId ?? null,
  });
  const created = await createOneTimePayment(ctx.userId, input);
  return { payment: serializeOneTimePayment(created) };
}

export async function updateOneTimePaymentOp(ctx: AgentContext, rawArgs: unknown) {
  const raw = (rawArgs ?? {}) as Record<string, unknown>;
  const { id } = z.object({ id: z.string().min(1) }).parse(raw);
  const patch: AgentOneTimePaymentPatch = agentUpdateOneTimePaymentSchema.parse(raw);

  const existing = await getOneTimePayment(ctx.userId, id);
  if (!existing) throw new AgentNotFoundError("One-time payment not found");

  const categoryId = await resolveCategoryId(ctx.userId, patch);
  const paymentMethodId = await resolvePaymentMethodId(ctx.userId, patch);

  const merged: Record<string, unknown> = {
    name: existing.name,
    vendor: existing.vendor,
    amount: minorToDecimalString(existing.amountMinor, existing.currency),
    currency: existing.currency,
    paidAt: existing.paidAt.toISOString(),
    notes: existing.notes,
    tags: existing.tags,
    categoryId: existing.categoryId,
    paymentMethodId: existing.paymentMethodId,
  };

  if (patch.name !== undefined) merged.name = patch.name;
  if (patch.amount !== undefined) merged.amount = amountToString(patch.amount);
  if (patch.currency !== undefined) merged.currency = patch.currency.toUpperCase();
  if (patch.paidAt !== undefined) merged.paidAt = patch.paidAt;
  if (patch.vendor !== undefined) merged.vendor = patch.vendor;
  if (patch.notes !== undefined) merged.notes = patch.notes;
  if (patch.tags !== undefined) merged.tags = patch.tags;
  if (categoryId !== undefined) merged.categoryId = categoryId;
  if (paymentMethodId !== undefined) merged.paymentMethodId = paymentMethodId;

  const input = oneTimePaymentInputSchema.parse(merged);
  const updated = await updateOneTimePayment(ctx.userId, id, input);
  return { payment: serializeOneTimePayment(updated) };
}

export async function deleteOneTimePaymentOp(ctx: AgentContext, rawArgs: unknown) {
  const { id } = z.object({ id: z.string().min(1) }).parse(rawArgs);
  try {
    await deleteOneTimePayment(ctx.userId, id);
  } catch (error) {
    if (error instanceof Error && /not found/i.test(error.message)) {
      throw new AgentNotFoundError("One-time payment not found");
    }
    throw error;
  }
  return { deleted: true, id };
}

// ---------------------------------------------------------------------------
// Dashboard & renewals
// ---------------------------------------------------------------------------

export async function dashboardSummaryOp(ctx: AgentContext) {
  const data = await getDashboardData(ctx.userId);
  return serializeDashboardSummary(data);
}

export const listUpcomingRenewalsArgsSchema = z.object({
  days: z.number().int().min(1).max(365).optional(),
});

export async function listUpcomingRenewalsOp(ctx: AgentContext, rawArgs: unknown) {
  const { days } = listUpcomingRenewalsArgsSchema.parse(rawArgs ?? {});
  const window = days ?? 30;
  const views = await listSubscriptions(ctx.userId, { includeArchived: false });
  const renewals = views
    .filter(
      (view) =>
        view.nextBillingDate !== null &&
        view.daysUntilNextBilling !== null &&
        view.daysUntilNextBilling <= window,
    )
    .sort((a, b) => a.nextBillingDate!.getTime() - b.nextBillingDate!.getTime())
    .slice(0, 100)
    .map((view) => ({
      subscriptionId: view.id,
      name: view.name,
      date: view.nextBillingDate!.toISOString(),
      daysUntil: view.daysUntilNextBilling!,
      amount: minorToDecimalString(view.amountMinor, view.currency),
      amountMinor: view.amountMinor,
      currency: view.currency,
      status: view.status,
    }));
  return { renewals, count: renewals.length, windowDays: window };
}
