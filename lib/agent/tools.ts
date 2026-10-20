import { z } from "zod";
import { categoryInputSchema } from "../validation";
import type { AgentContext } from "./context";
import {
  agentCreateOneTimePaymentSchema,
  agentCreatePaymentMethodSchema,
  agentCreateSubscriptionSchema,
  agentUpdateOneTimePaymentSchema,
  agentUpdateSubscriptionSchema,
  archiveSubscriptionOp,
  cancelSubscriptionOp,
  createCategoryOp,
  createOneTimePaymentOp,
  createPaymentMethodOp,
  createSubscriptionOp,
  dashboardSummaryOp,
  deleteOneTimePaymentOp,
  deleteSubscriptionOp,
  getSubscriptionOp,
  listCategoriesOp,
  listOneTimePaymentsArgsSchema,
  listOneTimePaymentsOp,
  listPaymentMethodsOp,
  listSubscriptionsArgsSchema,
  listSubscriptionsOp,
  listUpcomingRenewalsArgsSchema,
  listUpcomingRenewalsOp,
  updateOneTimePaymentOp,
  updateSubscriptionOp,
} from "./operations";

/**
 * The agent tool registry — the same contract shape as benchline's: a
 * snake_case verb_noun name, a title, a description an LLM can act on, zod
 * input/output schemas, and a `run` over the shared operations. The MCP
 * handler registers these verbatim; the registry itself is transport-free
 * so tests can pin the contract without a server.
 */

export interface AgentTool {
  name: string;
  title: string;
  description: string;
  readOnly: boolean;
  destructive?: boolean;
  inputSchema: z.ZodType;
  outputSchema: z.ZodType;
  run: (ctx: AgentContext, args: unknown) => Promise<unknown>;
}

const subscriptionOut = z.looseObject({
  id: z.string(),
  name: z.string(),
  amount: z.string(),
  amountMinor: z.number(),
  currency: z.string(),
  intervalCount: z.number(),
  intervalUnit: z.string(),
  status: z.string(),
  archived: z.boolean(),
});

const categoryOut = z.looseObject({
  id: z.string(),
  name: z.string(),
  color: z.string(),
});

const paymentMethodOut = z.looseObject({
  id: z.string(),
  name: z.string(),
  type: z.string(),
});

const idInput = z.object({ id: z.string().min(1).describe("The subscription id.") });

const paymentOut = z.looseObject({
  id: z.string(),
  name: z.string(),
  amount: z.string(),
  amountMinor: z.number(),
  currency: z.string(),
  paidAt: z.string().nullable(),
});

const paymentIdInput = z.object({
  id: z.string().min(1).describe("The one-time payment id."),
});

export const agentTools: AgentTool[] = [
  {
    name: "list_subscriptions",
    title: "List subscriptions",
    description:
      "List the user's subscriptions with computed next billing dates and monthly/yearly costs. Optional search matches name, provider, or tag; status filters by lifecycle state. Archived subscriptions are hidden unless includeArchived is true.",
    readOnly: true,
    inputSchema: listSubscriptionsArgsSchema,
    outputSchema: z.looseObject({
      subscriptions: z.array(subscriptionOut),
      count: z.number(),
    }),
    run: (ctx, args) => listSubscriptionsOp(ctx, args),
  },
  {
    name: "get_subscription",
    title: "Get a subscription",
    description: "Get one subscription by id, with its category, payment method, and computed billing dates.",
    readOnly: true,
    inputSchema: idInput,
    outputSchema: z.looseObject({ subscription: subscriptionOut }),
    run: (ctx, args) => getSubscriptionOp(ctx, args),
  },
  {
    name: "create_subscription",
    title: "Create a subscription",
    description:
      "Create a subscription. Required: name and amount (major units, e.g. 12.99 or \"12.99\"). Defaults: currency USD, billed every 1 MONTH starting from nextBillingDate (default: today). Link a category or payment method by id, or by exact name via categoryName / paymentMethodName (call list_categories / list_payment_methods first if unsure).",
    readOnly: false,
    inputSchema: agentCreateSubscriptionSchema,
    outputSchema: z.looseObject({ subscription: subscriptionOut }),
    run: (ctx, args) => createSubscriptionOp(ctx, args),
  },
  {
    name: "update_subscription",
    title: "Update a subscription",
    description:
      "Update fields of an existing subscription; only the fields provided change. Use nextBillingDate to move the billing anchor, status to change lifecycle state, and categoryName / paymentMethodName (or ids) to relink. Set categoryId or paymentMethodId to null to unlink.",
    readOnly: false,
    inputSchema: z.object({ id: z.string().min(1) }).extend(agentUpdateSubscriptionSchema.shape),
    outputSchema: z.looseObject({ subscription: subscriptionOut }),
    run: (ctx, args) => updateSubscriptionOp(ctx, args),
  },
  {
    name: "archive_subscription",
    title: "Archive a subscription",
    description:
      "Archive a subscription (hidden from lists and totals, restorable). Pass archived: false to restore an archived subscription.",
    readOnly: false,
    inputSchema: z.object({
      id: z.string().min(1),
      archived: z.boolean().optional().describe("Defaults to true; false restores."),
    }),
    outputSchema: z.looseObject({
      subscription: subscriptionOut.nullable(),
      archived: z.boolean(),
    }),
    run: (ctx, args) => archiveSubscriptionOp(ctx, args),
  },
  {
    name: "cancel_subscription",
    title: "Cancel a subscription",
    description:
      "Mark a subscription as cancelled. The record is kept (with its history); use archive_subscription to hide it, or delete_subscription to remove it permanently.",
    readOnly: false,
    inputSchema: idInput,
    outputSchema: z.looseObject({
      subscription: subscriptionOut.nullable(),
      status: z.literal("CANCELLED"),
    }),
    run: (ctx, args) => cancelSubscriptionOp(ctx, args),
  },
  {
    name: "delete_subscription",
    title: "Delete a subscription",
    description:
      "Permanently delete a subscription and its charges/price history. This cannot be undone — prefer archive_subscription unless the user explicitly wants permanent deletion.",
    readOnly: false,
    destructive: true,
    inputSchema: idInput,
    outputSchema: z.looseObject({ deleted: z.boolean(), id: z.string() }),
    run: (ctx, args) => deleteSubscriptionOp(ctx, args),
  },
  {
    name: "list_categories",
    title: "List categories",
    description: "List the user's categories with their subscription counts.",
    readOnly: true,
    inputSchema: z.object({}),
    outputSchema: z.looseObject({
      categories: z.array(categoryOut),
      count: z.number(),
    }),
    run: (ctx) => listCategoriesOp(ctx),
  },
  {
    name: "create_category",
    title: "Create a category",
    description: "Create a category. Color is a hex value like #7c6cf6 (defaults to #6366f1). Names must be unique per user.",
    readOnly: false,
    inputSchema: categoryInputSchema,
    outputSchema: z.looseObject({ category: categoryOut }),
    run: (ctx, args) => createCategoryOp(ctx, args),
  },
  {
    name: "list_payment_methods",
    title: "List payment methods",
    description:
      "List the user's saved payment methods (metadata only — labels, brand, last 4 digits; no real card data exists in Subscriptly).",
    readOnly: true,
    inputSchema: z.object({}),
    outputSchema: z.looseObject({
      paymentMethods: z.array(paymentMethodOut),
      count: z.number(),
    }),
    run: (ctx) => listPaymentMethodsOp(ctx),
  },
  {
    name: "create_payment_method",
    title: "Create a payment method",
    description:
      "Save a payment method's metadata (a label plus optional brand and last 4 digits — never a full card number). Type is CARD, BANK, PAYPAL, or OTHER.",
    readOnly: false,
    inputSchema: agentCreatePaymentMethodSchema,
    outputSchema: z.looseObject({ paymentMethod: paymentMethodOut }),
    run: (ctx, args) => createPaymentMethodOp(ctx, args),
  },
  {
    name: "list_one_time_payments",
    title: "List one-time payments",
    description:
      "List the user's one-time (non-recurring) payments — setup fees, domain purchases, one-off licenses — newest first. Optional month filter in yyyy-mm form (e.g. 2026-10).",
    readOnly: true,
    inputSchema: listOneTimePaymentsArgsSchema,
    outputSchema: z.looseObject({
      payments: z.array(paymentOut),
      count: z.number(),
    }),
    run: (ctx, args) => listOneTimePaymentsOp(ctx, args),
  },
  {
    name: "create_one_time_payment",
    title: "Create a one-time payment",
    description:
      "Record a one-off charge that is NOT a subscription (it never renews). Required: name and amount (major units, e.g. 19 or \"19.00\"). Defaults: currency USD, paidAt today. Link a category or payment method by id, or by exact name via categoryName / paymentMethodName.",
    readOnly: false,
    inputSchema: agentCreateOneTimePaymentSchema,
    outputSchema: z.looseObject({ payment: paymentOut }),
    run: (ctx, args) => createOneTimePaymentOp(ctx, args),
  },
  {
    name: "update_one_time_payment",
    title: "Update a one-time payment",
    description:
      "Update fields of an existing one-time payment; only the fields provided change. Set categoryId or paymentMethodId to null to unlink.",
    readOnly: false,
    inputSchema: z.object({ id: z.string().min(1) }).extend(agentUpdateOneTimePaymentSchema.shape),
    outputSchema: z.looseObject({ payment: paymentOut }),
    run: (ctx, args) => updateOneTimePaymentOp(ctx, args),
  },
  {
    name: "delete_one_time_payment",
    title: "Delete a one-time payment",
    description: "Permanently delete a one-time payment record. This cannot be undone.",
    readOnly: false,
    destructive: true,
    inputSchema: paymentIdInput,
    outputSchema: z.looseObject({ deleted: z.boolean(), id: z.string() }),
    run: (ctx, args) => deleteOneTimePaymentOp(ctx, args),
  },
  {
    name: "get_dashboard_summary",
    title: "Get the dashboard summary",
    description:
      "The dashboard headline numbers in the user's preferred currency: monthly and yearly totals, what's due in the next 7 days, active/trial counts, potential savings, and the next upcoming renewals.",
    readOnly: true,
    inputSchema: z.object({}),
    outputSchema: z.looseObject({
      currency: z.string(),
      activeCount: z.number(),
      trialCount: z.number(),
      totalCount: z.number(),
    }),
    run: (ctx) => dashboardSummaryOp(ctx),
  },
  {
    name: "list_upcoming_renewals",
    title: "List upcoming renewals",
    description:
      "Subscriptions renewing within the next N days (default 30, max 365), soonest first, with amounts and days remaining.",
    readOnly: true,
    inputSchema: listUpcomingRenewalsArgsSchema,
    outputSchema: z.looseObject({
      renewals: z.array(
        z.looseObject({
          subscriptionId: z.string(),
          name: z.string(),
          date: z.string(),
          daysUntil: z.number(),
          amount: z.string(),
          amountMinor: z.number(),
          currency: z.string(),
        }),
      ),
      count: z.number(),
      windowDays: z.number(),
    }),
    run: (ctx, args) => listUpcomingRenewalsOp(ctx, args),
  },
];
