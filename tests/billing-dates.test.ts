import { describe, expect, it } from 'vitest';
import {
  addInterval,
  daysUntil,
  nextBillingDate,
  projectCharges,
  type BillingInterval,
} from '../lib/billing/index';

/** Midnight UTC on the given calendar day (month is 1-based here). */
const d = (y: number, m: number, day: number): Date => new Date(Date.UTC(y, m - 1, day));

const MONTHLY: BillingInterval = { count: 1, unit: 'month' };
const YEARLY: BillingInterval = { count: 1, unit: 'year' };
const QUARTERLY: BillingInterval = { count: 3, unit: 'month' };
const WEEKLY: BillingInterval = { count: 1, unit: 'week' };
const BIWEEKLY: BillingInterval = { count: 2, unit: 'week' };

describe('addInterval — month-end clamping without drift', () => {
  it('Jan 31 monthly clamps to Feb 28 in a non-leap year, then returns to Mar 31', () => {
    const anchor = d(2025, 1, 31);
    expect(addInterval(anchor, MONTHLY)).toEqual(d(2025, 2, 28));
    expect(addInterval(anchor, MONTHLY, 2)).toEqual(d(2025, 3, 31));
    expect(addInterval(anchor, MONTHLY, 3)).toEqual(d(2025, 4, 30));
    expect(addInterval(anchor, MONTHLY, 4)).toEqual(d(2025, 5, 31));
  });

  it('Jan 31 monthly clamps to Feb 29 in a leap year', () => {
    const anchor = d(2024, 1, 31);
    expect(addInterval(anchor, MONTHLY)).toEqual(d(2024, 2, 29));
    expect(addInterval(anchor, MONTHLY, 2)).toEqual(d(2024, 3, 31));
    expect(addInterval(anchor, MONTHLY, 3)).toEqual(d(2024, 4, 30));
  });

  it('Feb 29 yearly anchor lands on Feb 28 in non-leap years and Feb 29 in leap years', () => {
    const anchor = d(2024, 2, 29);
    expect(addInterval(anchor, YEARLY, 1)).toEqual(d(2025, 2, 28));
    expect(addInterval(anchor, YEARLY, 2)).toEqual(d(2026, 2, 28));
    expect(addInterval(anchor, YEARLY, 3)).toEqual(d(2027, 2, 28));
    expect(addInterval(anchor, YEARLY, 4)).toEqual(d(2028, 2, 29));
  });

  it('Dec 31 + 1 month crosses the year boundary to Jan 31', () => {
    expect(addInterval(d(2025, 12, 31), MONTHLY)).toEqual(d(2026, 1, 31));
  });

  it('Oct 31 quarterly goes to Jan 31, then Apr 30', () => {
    const anchor = d(2025, 10, 31);
    expect(addInterval(anchor, QUARTERLY, 1)).toEqual(d(2026, 1, 31));
    expect(addInterval(anchor, QUARTERLY, 2)).toEqual(d(2026, 4, 30));
    expect(addInterval(anchor, QUARTERLY, 4)).toEqual(d(2026, 10, 31));
  });

  it('preserves the UTC time-of-day when clamping', () => {
    const anchor = new Date(Date.UTC(2025, 0, 31, 13, 45, 30, 250));
    expect(addInterval(anchor, MONTHLY)).toEqual(new Date(Date.UTC(2025, 1, 28, 13, 45, 30, 250)));
  });

  it('times = 0 returns the same instant', () => {
    const anchor = d(2025, 1, 31);
    expect(addInterval(anchor, MONTHLY, 0).getTime()).toBe(anchor.getTime());
  });
});

describe('addInterval — day and week units', () => {
  it('weekly steps by 7 days', () => {
    const anchor = d(2025, 1, 6); // Monday
    expect(addInterval(anchor, WEEKLY)).toEqual(d(2025, 1, 13));
    expect(addInterval(anchor, WEEKLY, 3)).toEqual(d(2025, 1, 27));
  });

  it('biweekly steps by 14 days', () => {
    const anchor = d(2025, 1, 6);
    expect(addInterval(anchor, BIWEEKLY)).toEqual(d(2025, 1, 20));
    expect(addInterval(anchor, BIWEEKLY, 2)).toEqual(d(2025, 2, 3));
  });

  it('supports a custom 45-day interval', () => {
    const anchor = d(2025, 1, 1);
    const interval: BillingInterval = { count: 45, unit: 'day' };
    expect(addInterval(anchor, interval)).toEqual(d(2025, 2, 15));
    expect(addInterval(anchor, interval, 2)).toEqual(d(2025, 4, 1));
  });
});

describe('nextBillingDate', () => {
  it('returns the anchor when `after` is before the anchor', () => {
    const anchor = d(2025, 6, 15);
    expect(nextBillingDate(anchor, MONTHLY, d(2025, 1, 1))).toEqual(anchor);
    expect(nextBillingDate(anchor, MONTHLY, d(2025, 6, 14))).toEqual(anchor);
  });

  it('is strictly after: an exact billing date rolls to the next one', () => {
    const anchor = d(2025, 1, 31);
    expect(nextBillingDate(anchor, MONTHLY, d(2025, 1, 31))).toEqual(d(2025, 2, 28));
    expect(nextBillingDate(anchor, MONTHLY, d(2025, 2, 28))).toEqual(d(2025, 3, 31));
    expect(nextBillingDate(anchor, MONTHLY, d(2025, 3, 31))).toEqual(d(2025, 4, 30));
  });

  it('finds the upcoming clamped date mid-sequence', () => {
    const anchor = d(2025, 1, 31);
    expect(nextBillingDate(anchor, MONTHLY, d(2025, 1, 30))).toEqual(d(2025, 1, 31));
    expect(nextBillingDate(anchor, MONTHLY, d(2025, 2, 27))).toEqual(d(2025, 2, 28));
  });

  it('handles leap-day results years into the sequence without drift', () => {
    const anchor = d(2020, 3, 31);
    expect(nextBillingDate(anchor, MONTHLY, d(2024, 2, 27))).toEqual(d(2024, 2, 29));
    expect(nextBillingDate(anchor, MONTHLY, d(2024, 2, 29))).toEqual(d(2024, 3, 31));
  });

  it('is arithmetically correct many years after the anchor', () => {
    const anchor = d(2025, 1, 31);
    expect(nextBillingDate(anchor, MONTHLY, d(2030, 12, 25))).toEqual(d(2030, 12, 31));
    expect(nextBillingDate(anchor, MONTHLY, d(2030, 12, 31))).toEqual(d(2031, 1, 31));
  });

  it('Feb 29 yearly anchor: Feb 28 in non-leap years, Feb 29 in leap years', () => {
    const anchor = d(2024, 2, 29);
    expect(nextBillingDate(anchor, YEARLY, d(2025, 2, 27))).toEqual(d(2025, 2, 28));
    expect(nextBillingDate(anchor, YEARLY, d(2025, 2, 28))).toEqual(d(2026, 2, 28));
    expect(nextBillingDate(anchor, YEARLY, d(2027, 3, 1))).toEqual(d(2028, 2, 29));
    expect(nextBillingDate(anchor, YEARLY, d(2028, 2, 29))).toEqual(d(2029, 2, 28));
  });

  it('quarterly from Oct 31 hits Jan 31 then Apr 30', () => {
    const anchor = d(2025, 10, 31);
    expect(nextBillingDate(anchor, QUARTERLY, d(2025, 10, 31))).toEqual(d(2026, 1, 31));
    expect(nextBillingDate(anchor, QUARTERLY, d(2026, 1, 31))).toEqual(d(2026, 4, 30));
  });

  it('weekly and biweekly sequences', () => {
    const anchor = d(2025, 1, 6);
    expect(nextBillingDate(anchor, WEEKLY, d(2025, 1, 6))).toEqual(d(2025, 1, 13));
    expect(nextBillingDate(anchor, WEEKLY, d(2025, 1, 12))).toEqual(d(2025, 1, 13));
    expect(nextBillingDate(anchor, BIWEEKLY, d(2025, 2, 2))).toEqual(d(2025, 2, 3));
    expect(nextBillingDate(anchor, BIWEEKLY, d(2025, 2, 3))).toEqual(d(2025, 2, 17));
  });

  it('stays on the weekly grid a decade out', () => {
    const anchor = d(2025, 1, 6);
    const after = d(2035, 1, 5);
    const next = nextBillingDate(anchor, WEEKLY, after);
    expect(next.getTime()).toBeGreaterThan(after.getTime());
    expect(next.getTime() - after.getTime()).toBeLessThanOrEqual(7 * 86_400_000);
    expect((next.getTime() - anchor.getTime()) % (7 * 86_400_000)).toBe(0);
  });

  it('custom 45-day interval', () => {
    const anchor = d(2025, 1, 1);
    const interval: BillingInterval = { count: 45, unit: 'day' };
    expect(nextBillingDate(anchor, interval, d(2025, 2, 14))).toEqual(d(2025, 2, 15));
    expect(nextBillingDate(anchor, interval, d(2025, 2, 15))).toEqual(d(2025, 4, 1));
  });
});

describe('projectCharges', () => {
  it('monthly over a 12-month window yields 12 charges, ascending, with the amount', () => {
    const charges = projectCharges(d(2025, 1, 15), MONTHLY, 1599, d(2025, 1, 1), d(2025, 12, 31));
    expect(charges).toHaveLength(12);
    expect(charges[0]).toEqual({ date: d(2025, 1, 15), amountMinor: 1599 });
    expect(charges[11]).toEqual({ date: d(2025, 12, 15), amountMinor: 1599 });
    for (let i = 1; i < charges.length; i += 1) {
      expect(charges[i].date.getTime()).toBeGreaterThan(charges[i - 1].date.getTime());
    }
  });

  it('window boundaries are inclusive on both ends', () => {
    const charges = projectCharges(d(2025, 1, 15), MONTHLY, 500, d(2025, 1, 15), d(2025, 1, 15));
    expect(charges).toEqual([{ date: d(2025, 1, 15), amountMinor: 500 }]);
  });

  it('quarterly over a calendar year yields 4 charges', () => {
    const charges = projectCharges(d(2025, 1, 1), QUARTERLY, 3000, d(2025, 1, 1), d(2025, 12, 31));
    expect(charges.map((c) => c.date)).toEqual([d(2025, 1, 1), d(2025, 4, 1), d(2025, 7, 1), d(2025, 10, 1)]);
    expect(charges.every((c) => c.amountMinor === 3000)).toBe(true);
  });

  it('weekly within one month', () => {
    const charges = projectCharges(d(2025, 1, 6), WEEKLY, 1000, d(2025, 1, 1), d(2025, 1, 31));
    expect(charges.map((c) => c.date)).toEqual([d(2025, 1, 6), d(2025, 1, 13), d(2025, 1, 20), d(2025, 1, 27)]);
  });

  it('biweekly across a month boundary', () => {
    const charges = projectCharges(d(2025, 1, 6), BIWEEKLY, 2500, d(2025, 1, 1), d(2025, 2, 28));
    expect(charges.map((c) => c.date)).toEqual([d(2025, 1, 6), d(2025, 1, 20), d(2025, 2, 3), d(2025, 2, 17)]);
  });

  it('month-end clamped dates inside a projection stay on the anchor day', () => {
    const charges = projectCharges(d(2025, 1, 31), MONTHLY, 999, d(2025, 2, 1), d(2025, 4, 30));
    expect(charges.map((c) => c.date)).toEqual([d(2025, 2, 28), d(2025, 3, 31), d(2025, 4, 30)]);
  });

  it('is empty when the whole window precedes the anchor', () => {
    expect(projectCharges(d(2025, 6, 15), MONTHLY, 100, d(2025, 1, 1), d(2025, 3, 1))).toEqual([]);
  });

  it('is empty when from is after to', () => {
    expect(projectCharges(d(2025, 1, 15), MONTHLY, 100, d(2025, 6, 1), d(2025, 1, 1))).toEqual([]);
  });
});

describe('daysUntil (UTC calendar days)', () => {
  it('counts 1 across a month boundary', () => {
    expect(daysUntil(d(2025, 10, 1), d(2025, 9, 30))).toBe(1);
  });

  it('counts 1 across a year boundary', () => {
    expect(daysUntil(d(2026, 1, 1), d(2025, 12, 31))).toBe(1);
  });

  it('is 0 for the same instant and for the same UTC calendar day', () => {
    const now = d(2025, 5, 10);
    expect(daysUntil(now, now)).toBe(0);
    expect(
      daysUntil(new Date(Date.UTC(2025, 4, 10, 23, 0)), new Date(Date.UTC(2025, 4, 10, 1, 0))),
    ).toBe(0);
  });

  it('counts calendar days, not 24-hour spans', () => {
    const now = new Date(Date.UTC(2025, 8, 30, 23, 30));
    const date = new Date(Date.UTC(2025, 9, 1, 0, 15));
    expect(daysUntil(date, now)).toBe(1);
  });

  it('is negative when the date is in the past', () => {
    expect(daysUntil(d(2025, 9, 29), d(2025, 9, 30))).toBe(-1);
    expect(daysUntil(d(2025, 9, 1), d(2025, 10, 1))).toBe(-30);
  });

  it('spans February correctly in leap and non-leap years', () => {
    expect(daysUntil(d(2025, 3, 1), d(2025, 2, 1))).toBe(28);
    expect(daysUntil(d(2024, 3, 1), d(2024, 2, 1))).toBe(29);
  });
});

describe('invalid intervals throw RangeError', () => {
  const invalid: BillingInterval[] = [
    { count: 0, unit: 'month' },
    { count: -1, unit: 'week' },
    { count: 1.5, unit: 'month' },
    { count: Number.NaN, unit: 'year' },
  ];

  it('addInterval rejects invalid intervals and invalid times', () => {
    for (const interval of invalid) {
      expect(() => addInterval(d(2025, 1, 1), interval)).toThrow(RangeError);
    }
    expect(() => addInterval(d(2025, 1, 1), MONTHLY, -1)).toThrow(RangeError);
    expect(() => addInterval(d(2025, 1, 1), MONTHLY, 1.5)).toThrow(RangeError);
  });

  it('nextBillingDate and projectCharges reject invalid intervals', () => {
    for (const interval of invalid) {
      expect(() => nextBillingDate(d(2025, 1, 1), interval, d(2025, 2, 1))).toThrow(RangeError);
      expect(() =>
        projectCharges(d(2025, 1, 1), interval, 100, d(2025, 1, 1), d(2025, 12, 31)),
      ).toThrow(RangeError);
    }
  });
});
