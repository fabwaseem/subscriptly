import {
  daysUntil,
  monthlyEquivalentMinor,
  nextBillingDate,
  projectCharges,
  yearlyEquivalentMinor,
  type BillingInterval,
} from "./billing";
import type { IntervalUnit } from "./generated/prisma/enums";

/**
 * Adapter between Prisma's recurrence representation
 * (intervalCount x IntervalUnit, QUARTER = count x 3 months)
 * and the standalone billing engine (count x 'day'|'week'|'month'|'year').
 * All billing math in the app goes through here — never reimplemented.
 */

export interface RecurrenceLike {
  intervalCount: number;
  intervalUnit: IntervalUnit;
  billingAnchor: Date;
}

export function toBillingInterval(rec: Pick<RecurrenceLike, "intervalCount" | "intervalUnit">): BillingInterval {
  switch (rec.intervalUnit) {
    case "WEEK":
      return { count: rec.intervalCount, unit: "week" };
    case "MONTH":
      return { count: rec.intervalCount, unit: "month" };
    case "QUARTER":
      return { count: rec.intervalCount * 3, unit: "month" };
    case "YEAR":
      return { count: rec.intervalCount, unit: "year" };
  }
}

/** Next charge date strictly after `now` (defaults to the current instant). */
export function nextBillingFor(sub: RecurrenceLike, now: Date = new Date()): Date {
  return nextBillingDate(sub.billingAnchor, toBillingInterval(sub), now);
}

export function daysUntilBilling(sub: RecurrenceLike, now: Date = new Date()): number {
  return daysUntil(nextBillingFor(sub, now), now);
}

/** Normalized monthly cost in minor units (engine rounding conventions apply). */
export function monthlyCostMinor(sub: RecurrenceLike & { amountMinor: number }): number {
  return monthlyEquivalentMinor(sub.amountMinor, toBillingInterval(sub));
}

/** Normalized yearly cost in minor units. */
export function yearlyCostMinor(sub: RecurrenceLike & { amountMinor: number }): number {
  return yearlyEquivalentMinor(sub.amountMinor, toBillingInterval(sub));
}

export interface ProjectedCharge {
  date: Date;
  amountMinor: number;
}

/** All charges of a subscription inside [from, to], ascending. */
export function projectChargesFor(
  sub: RecurrenceLike & { amountMinor: number },
  from: Date,
  to: Date,
): ProjectedCharge[] {
  return projectCharges(sub.billingAnchor, toBillingInterval(sub), sub.amountMinor, from, to);
}

/** Human label: "Monthly", "Yearly", "Quarterly", "Weekly", "Every 2 weeks", "Every 3 months". */
export function describeInterval(intervalCount: number, unit: IntervalUnit): string {
  if (intervalCount === 1) {
    switch (unit) {
      case "WEEK":
        return "Weekly";
      case "MONTH":
        return "Monthly";
      case "QUARTER":
        return "Quarterly";
      case "YEAR":
        return "Yearly";
    }
  }
  const unitLabel = { WEEK: "weeks", MONTH: "months", QUARTER: "quarters", YEAR: "years" }[unit];
  return `Every ${intervalCount} ${unitLabel}`;
}
