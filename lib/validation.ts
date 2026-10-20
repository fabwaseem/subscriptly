import { z } from "zod";

export const intervalUnitSchema = z.enum(["WEEK", "MONTH", "QUARTER", "YEAR"]);
export const subscriptionStatusSchema = z.enum(["ACTIVE", "TRIAL", "PAUSED", "CANCELLED", "EXPIRED"]);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v === "" ? null : v));

/** Shared by the subscription form (client) and the server action. */
export const subscriptionInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  provider: optionalText(120),
  website: z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .transform((v) => (v === "" ? null : v))
    .refine((v) => v === null || v === undefined || /^https?:\/\//i.test(v), {
      message: "Website must start with http:// or https://",
    }),
  description: optionalText(2000),
  /** Decimal string in major units, e.g. "12.99". Parsed against `currency`. */
  amount: z.string().trim().min(1, "Amount is required"),
  currency: z.string().trim().length(3).transform((v) => v.toUpperCase()),
  intervalCount: z.number().int().min(1).max(365),
  intervalUnit: intervalUnitSchema,
  /** ISO date (yyyy-mm-dd) of a known billing date; the recurrence anchor. */
  billingAnchor: z.string().min(1, "Billing date is required"),
  startDate: z.string().optional().nullable(),
  trialEndsAt: z.string().optional().nullable(),
  status: subscriptionStatusSchema,
  categoryId: z.string().optional().nullable(),
  paymentMethodId: z.string().optional().nullable(),
  notes: optionalText(2000),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
});

export type SubscriptionInput = z.infer<typeof subscriptionInputSchema>;

export const categoryInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(60),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a hex value like #7c6cf6")
    .default("#6366f1"),
  icon: z.string().trim().max(40).optional().nullable(),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const paymentMethodInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  type: z.enum(["CARD", "BANK", "PAYPAL", "OTHER"]).default("CARD"),
  brand: optionalText(40),
  last4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Last 4 must be exactly 4 digits")
    .optional()
    .nullable()
    .or(z.literal("")),
  expiryMonth: z.number().int().min(1).max(12).optional().nullable(),
  expiryYear: z.number().int().min(2024).max(2100).optional().nullable(),
  isDefault: z.boolean().default(false),
});

export type PaymentMethodInput = z.infer<typeof paymentMethodInputSchema>;

export const preferencesInputSchema = z.object({
  currency: z.string().trim().length(3).transform((v) => v.toUpperCase()),
  timezone: z.string().trim().min(1).max(60),
  theme: z.enum(["light", "dark", "system"]),
  weeklySummaryEnabled: z.boolean(),
  emailNotifications: z.boolean(),
  renewalReminderDays: z.number().int().min(0).max(60),
  trialReminderDays: z.number().int().min(0).max(30),
});

export type PreferencesInput = z.infer<typeof preferencesInputSchema>;

export const chargeInputSchema = z.object({
  amount: z.string().trim().min(1, "Amount is required"),
  chargedAt: z.string().min(1, "Date is required"),
  note: optionalText(300),
});

export type ChargeInput = z.infer<typeof chargeInputSchema>;

export const oneTimePaymentInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  vendor: optionalText(120),
  /** Decimal string in major units, e.g. "19.00". Parsed against `currency`. */
  amount: z.string().trim().min(1, "Amount is required"),
  currency: z.string().trim().length(3).transform((v) => v.toUpperCase()),
  /** ISO date (yyyy-mm-dd) the payment was made. */
  paidAt: z.string().min(1, "Payment date is required"),
  categoryId: z.string().optional().nullable(),
  paymentMethodId: z.string().optional().nullable(),
  notes: optionalText(2000),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
});

export type OneTimePaymentInput = z.infer<typeof oneTimePaymentInputSchema>;

export const apiKeyInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(60),
});

export type ApiKeyInput = z.infer<typeof apiKeyInputSchema>;
