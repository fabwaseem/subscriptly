/**
 * subscriptly-billing-engine
 *
 * Pure, dependency-free billing math for subscription management.
 * All date arithmetic is done in UTC. All money amounts are integer minor
 * units (cents); the only divisions happen inside the normalization helpers
 * and are rounded exactly once, at the end.
 */

export type IntervalUnit = 'day' | 'week' | 'month' | 'year';

export interface BillingInterval {
  /** Number of units per billing period. Must be an integer >= 1. */
  count: number;
  unit: IntervalUnit;
}

const MS_PER_DAY = 86_400_000;

const VALID_UNITS: readonly IntervalUnit[] = ['day', 'week', 'month', 'year'];

function validateInterval(interval: BillingInterval): void {
  if (
    interval === null ||
    typeof interval !== 'object' ||
    typeof interval.count !== 'number' ||
    !Number.isInteger(interval.count) ||
    interval.count < 1 ||
    !VALID_UNITS.includes(interval.unit)
  ) {
    throw new RangeError(
      `Invalid billing interval: count must be an integer >= 1 and unit one of ${VALID_UNITS.join(', ')}; got ${JSON.stringify(interval)}`,
    );
  }
}

function validateTimes(times: number): void {
  if (!Number.isInteger(times) || times < 0) {
    throw new RangeError(`times must be a non-negative integer; got ${times}`);
  }
}

/** Whole days per single interval step, for day/week units. */
function stepDays(interval: BillingInterval): number {
  return interval.count * (interval.unit === 'week' ? 7 : 1);
}

/** Whole months per single interval step, for month/year units. */
function stepMonths(interval: BillingInterval): number {
  return interval.count * (interval.unit === 'year' ? 12 : 1);
}

function isMonthBased(interval: BillingInterval): boolean {
  return interval.unit === 'month' || interval.unit === 'year';
}

/** Number of days in the given UTC month (month is 0-based). */
function lastDayOfMonthUTC(year: number, month: number): number {
  // Day 0 of the following month is the last day of this month.
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

/**
 * The k-th billing date in the sequence anchored at `anchor` (k = 0 is the
 * anchor itself). Month/year steps clamp the day-of-month to the last valid
 * day of the target month, always computed from the ANCHOR's day-of-month,
 * so the sequence never drifts (Jan 31 -> Feb 28 -> Mar 31, not Mar 28).
 * The anchor's UTC time-of-day is preserved on every occurrence.
 */
function billingDateAt(anchor: Date, interval: BillingInterval, k: number): Date {
  if (!isMonthBased(interval)) {
    return new Date(anchor.getTime() + k * stepDays(interval) * MS_PER_DAY);
  }
  const totalMonths =
    anchor.getUTCFullYear() * 12 + anchor.getUTCMonth() + k * stepMonths(interval);
  const year = Math.floor(totalMonths / 12);
  const month = totalMonths - year * 12;
  const day = Math.min(anchor.getUTCDate(), lastDayOfMonthUTC(year, month));
  return new Date(
    Date.UTC(
      year,
      month,
      day,
      anchor.getUTCHours(),
      anchor.getUTCMinutes(),
      anchor.getUTCSeconds(),
      anchor.getUTCMilliseconds(),
    ),
  );
}

/**
 * Smallest index k >= 0 whose billing date satisfies the comparison against
 * `target` (strictly greater when `strict` is true, greater-or-equal
 * otherwise). The starting estimate is computed arithmetically from the
 * elapsed months/days, so the adjustment loops run at most a couple of
 * iterations regardless of how far `target` is from the anchor.
 */
function firstIndex(
  anchor: Date,
  interval: BillingInterval,
  target: Date,
  strict: boolean,
): number {
  const targetMs = target.getTime();
  const matches = (k: number): boolean => {
    const t = billingDateAt(anchor, interval, k).getTime();
    return strict ? t > targetMs : t >= targetMs;
  };

  let k: number;
  if (isMonthBased(interval)) {
    const anchorIdx = anchor.getUTCFullYear() * 12 + anchor.getUTCMonth();
    const targetIdx = target.getUTCFullYear() * 12 + target.getUTCMonth();
    k = Math.max(0, Math.floor((targetIdx - anchorIdx) / stepMonths(interval)));
  } else {
    const stepMs = stepDays(interval) * MS_PER_DAY;
    k = Math.max(0, Math.floor((targetMs - anchor.getTime()) / stepMs));
  }
  while (!matches(k)) k += 1;
  while (k > 0 && matches(k - 1)) k -= 1;
  return k;
}

/**
 * Add `interval` to `date`, `times` times over (default 1). Month/year
 * additions clamp to the last valid day of the target month, computed from
 * the original day-of-month so repeated additions never drift.
 */
export function addInterval(date: Date, interval: BillingInterval, times = 1): Date {
  validateInterval(interval);
  validateTimes(times);
  return billingDateAt(date, interval, times);
}

/**
 * The first billing date strictly after `after`, in the sequence anchored
 * at `anchor` (the anchor itself is a billing date). If `after` is before
 * the anchor, the anchor is returned.
 */
export function nextBillingDate(anchor: Date, interval: BillingInterval, after: Date): Date {
  validateInterval(interval);
  return billingDateAt(anchor, interval, firstIndex(anchor, interval, after, true));
}

/**
 * Every charge in the anchored sequence whose date falls inside the
 * inclusive window [from, to], in ascending order. Returns an empty array
 * when the window contains no billing date (including when it ends before
 * the anchor, or from > to).
 */
export function projectCharges(
  anchor: Date,
  interval: BillingInterval,
  amountMinor: number,
  from: Date,
  to: Date,
): { date: Date; amountMinor: number }[] {
  validateInterval(interval);
  const charges: { date: Date; amountMinor: number }[] = [];
  if (from.getTime() > to.getTime()) return charges;
  let k = firstIndex(anchor, interval, from, false);
  for (
    let date = billingDateAt(anchor, interval, k);
    date.getTime() <= to.getTime();
    date = billingDateAt(anchor, interval, (k += 1))
  ) {
    charges.push({ date, amountMinor });
  }
  return charges;
}

/**
 * How many times the interval occurs per year.
 *
 * Convention (fixed, do not "improve"): a year is exactly 365 days and
 * exactly 52 weeks. So day -> 365/count, week -> 52/count,
 * month -> 12/count, year -> 1/count. Fractional results are expected
 * (e.g. { count: 45, unit: 'day' } -> 8.111...).
 */
export function occurrenceCountPerYear(interval: BillingInterval): number {
  validateInterval(interval);
  switch (interval.unit) {
    case 'day':
      return 365 / interval.count;
    case 'week':
      return 52 / interval.count;
    case 'month':
      return 12 / interval.count;
    case 'year':
      return 1 / interval.count;
  }
}

/**
 * The cost of one charge normalized to a monthly cost, in integer minor
 * units: round(amount * occurrencesPerYear / 12).
 */
export function monthlyEquivalentMinor(amountMinor: number, interval: BillingInterval): number {
  return Math.round((amountMinor * occurrenceCountPerYear(interval)) / 12);
}

/**
 * The cost of one charge normalized to a yearly cost, in integer minor
 * units: round(amount * occurrencesPerYear).
 */
export function yearlyEquivalentMinor(amountMinor: number, interval: BillingInterval): number {
  return Math.round(amountMinor * occurrenceCountPerYear(interval));
}

/**
 * Whole UTC calendar days from `now` to `date`: the number of UTC midnights
 * between the two instants. Positive when `date` falls on a later UTC
 * calendar day than `now`, negative when earlier, 0 when both fall on the
 * same UTC calendar day (regardless of time-of-day).
 */
export function daysUntil(date: Date, now: Date): number {
  const a = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const b = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((a - b) / MS_PER_DAY);
}
