import { minorToDecimalString } from "./money";
import type { SubscriptionInput } from "./validation";

/**
 * One-time payment → subscription conversion: pure prefill mapping.
 *
 * The payment's facts (name, vendor, amount, currency, category, payment
 * method, notes, tags) carry over; the user only chooses how often it
 * renews. The first renewal (the form's billing anchor) defaults to
 * paidAt + interval and stays editable in the form.
 */

export type ConversionPreset = "monthly" | "quarterly" | "yearly";

export const CONVERSION_PRESETS: Record<
  ConversionPreset,
  { label: string; intervalCount: number; intervalUnit: "MONTH" | "YEAR" }
> = {
  monthly: { label: "Monthly", intervalCount: 1, intervalUnit: "MONTH" },
  quarterly: { label: "Quarterly", intervalCount: 3, intervalUnit: "MONTH" },
  yearly: { label: "Yearly", intervalCount: 1, intervalUnit: "YEAR" },
};

export interface ConvertiblePayment {
  name: string;
  vendor: string | null;
  amountMinor: number;
  currency: string;
  /** ISO timestamp of when the payment was made. */
  paidAt: string;
  notes: string | null;
  tags: string[];
  category: { id: string } | null;
  paymentMethod: { id: string } | null;
}

/**
 * paidAt + interval as a yyyy-mm-dd date. Computed in UTC with month-end
 * clamping (Jan 31 + 1 month → Feb 28), so the result is identical in
 * every timezone — the form's dates are all UTC calendar dates.
 */
export function defaultNextBillingDate(
  paidAtIso: string,
  intervalCount: number,
  intervalUnit: "WEEK" | "MONTH" | "YEAR",
): string {
  const paid = new Date(paidAtIso);
  const year = paid.getUTCFullYear();
  const month = paid.getUTCMonth();
  const day = paid.getUTCDate();

  if (intervalUnit === "WEEK") {
    return new Date(Date.UTC(year, month, day) + intervalCount * 7 * 86_400_000)
      .toISOString()
      .slice(0, 10);
  }
  let nextYear = year;
  let nextMonth = month;
  if (intervalUnit === "YEAR") {
    nextYear = year + intervalCount;
  } else {
    const total = month + intervalCount;
    nextYear = year + Math.floor(total / 12);
    nextMonth = total % 12;
  }
  const lastDay = new Date(Date.UTC(nextYear, nextMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, lastDay);
  return new Date(Date.UTC(nextYear, nextMonth, clampedDay)).toISOString().slice(0, 10);
}

export function buildConversionDefaults(
  payment: ConvertiblePayment,
  preset: ConversionPreset,
): SubscriptionInput {
  const { intervalCount, intervalUnit } = CONVERSION_PRESETS[preset];
  return {
    name: payment.name,
    provider: payment.vendor,
    website: null,
    description: null,
    amount: minorToDecimalString(payment.amountMinor, payment.currency),
    currency: payment.currency,
    intervalCount,
    intervalUnit,
    billingAnchor: defaultNextBillingDate(payment.paidAt, intervalCount, intervalUnit),
    startDate: payment.paidAt.slice(0, 10),
    trialEndsAt: null,
    status: "ACTIVE",
    categoryId: payment.category?.id ?? null,
    paymentMethodId: payment.paymentMethod?.id ?? null,
    notes: payment.notes,
    tags: payment.tags,
  };
}
