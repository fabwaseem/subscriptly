import { describe, expect, it } from 'vitest';
import {
  monthlyEquivalentMinor,
  occurrenceCountPerYear,
  yearlyEquivalentMinor,
  type BillingInterval,
} from '../lib/billing/index';

describe('occurrenceCountPerYear', () => {
  it('uses the fixed convention: 365-day year, 52-week year', () => {
    expect(occurrenceCountPerYear({ count: 1, unit: 'day' })).toBe(365);
    expect(occurrenceCountPerYear({ count: 1, unit: 'week' })).toBe(52);
    expect(occurrenceCountPerYear({ count: 1, unit: 'month' })).toBe(12);
    expect(occurrenceCountPerYear({ count: 1, unit: 'year' })).toBe(1);
  });

  it('divides by the interval count', () => {
    expect(occurrenceCountPerYear({ count: 2, unit: 'week' })).toBe(26);
    expect(occurrenceCountPerYear({ count: 3, unit: 'month' })).toBe(4); // quarterly
    expect(occurrenceCountPerYear({ count: 6, unit: 'month' })).toBe(2); // semiannual
    expect(occurrenceCountPerYear({ count: 2, unit: 'year' })).toBe(0.5); // biennial
  });

  it('returns fractional values for non-divisor day counts', () => {
    expect(occurrenceCountPerYear({ count: 45, unit: 'day' })).toBeCloseTo(365 / 45, 10);
    expect(occurrenceCountPerYear({ count: 7, unit: 'day' })).toBeCloseTo(365 / 7, 10);
  });
});

describe('monthlyEquivalentMinor — exact integer results', () => {
  it('$15.99 monthly stays 1599', () => {
    expect(monthlyEquivalentMinor(1599, { count: 1, unit: 'month' })).toBe(1599);
  });

  it('$99 yearly normalizes to 825 per month', () => {
    expect(monthlyEquivalentMinor(9900, { count: 1, unit: 'year' })).toBe(825);
  });

  it('$10 weekly normalizes to 4333 per month', () => {
    // round(1000 * 52 / 12) = round(4333.33...)
    expect(monthlyEquivalentMinor(1000, { count: 1, unit: 'week' })).toBe(4333);
  });

  it('$30 quarterly normalizes to 1000 per month', () => {
    expect(monthlyEquivalentMinor(3000, { count: 3, unit: 'month' })).toBe(1000);
  });

  it('rounds once, to the nearest minor unit', () => {
    // 1599 * 1 / 12 = 133.25 -> 133
    expect(monthlyEquivalentMinor(1599, { count: 1, unit: 'year' })).toBe(133);
    // 500 * 26 / 12 = 1083.33... -> 1083
    expect(monthlyEquivalentMinor(500, { count: 2, unit: 'week' })).toBe(1083);
    // 100 * 365 / 12 = 3041.66... -> 3042
    expect(monthlyEquivalentMinor(100, { count: 1, unit: 'day' })).toBe(3042);
  });
});

describe('yearlyEquivalentMinor — exact integer results', () => {
  it('$15.99 monthly normalizes to 19188 per year', () => {
    expect(yearlyEquivalentMinor(1599, { count: 1, unit: 'month' })).toBe(19188);
  });

  it('$99 yearly stays 9900', () => {
    expect(yearlyEquivalentMinor(9900, { count: 1, unit: 'year' })).toBe(9900);
  });

  it('$10 weekly normalizes to 52000 per year', () => {
    expect(yearlyEquivalentMinor(1000, { count: 1, unit: 'week' })).toBe(52000);
  });

  it('$30 quarterly normalizes to 12000 per year', () => {
    expect(yearlyEquivalentMinor(3000, { count: 3, unit: 'month' })).toBe(12000);
  });

  it('daily and biennial intervals', () => {
    expect(yearlyEquivalentMinor(100, { count: 1, unit: 'day' })).toBe(36500);
    // 999 * 0.5 = 499.5 -> 500 (rounds half up)
    expect(yearlyEquivalentMinor(999, { count: 2, unit: 'year' })).toBe(500);
  });

  it('monthly and yearly equivalents are consistent for monthly billing', () => {
    const monthly = monthlyEquivalentMinor(1599, { count: 1, unit: 'month' });
    const yearly = yearlyEquivalentMinor(1599, { count: 1, unit: 'month' });
    expect(yearly).toBe(monthly * 12);
  });
});

describe('invalid intervals throw RangeError in the money helpers', () => {
  const invalid: BillingInterval[] = [
    { count: 0, unit: 'month' },
    { count: -3, unit: 'day' },
    { count: 2.5, unit: 'week' },
    { count: Number.POSITIVE_INFINITY, unit: 'year' },
  ];

  it('occurrenceCountPerYear, monthlyEquivalentMinor and yearlyEquivalentMinor reject them', () => {
    for (const interval of invalid) {
      expect(() => occurrenceCountPerYear(interval)).toThrow(RangeError);
      expect(() => monthlyEquivalentMinor(1000, interval)).toThrow(RangeError);
      expect(() => yearlyEquivalentMinor(1000, interval)).toThrow(RangeError);
    }
  });
});
