import { describeInterval } from "@/lib/billing-adapter";
import type { YearlyRow } from "@/components/analytics/yearly-table";
import { prisma } from "@/lib/db";
import { getPreferences } from "@/lib/services/preferences";
import { convertMinor, loadFxRates, type FxRates } from "@/lib/services/fx";
import { listSubscriptions } from "@/lib/services/subscriptions";

/**
 * Analytics aggregation — extracted verbatim from the analytics page so the
 * page can fetch it client-side through TanStack Query. The computation is
 * unchanged (including the FX conversion contract: when a rate exists for
 * every foreign currency, all tables convert into the preferred currency
 * and otherCurrencies is empty; otherwise the old preferred-currency-only
 * figures render). Everything returned is render-ready plain data: dates
 * are pre-formatted strings, so nothing Date-shaped crosses to the client.
 */

export interface PriceIncreaseRow {
  id: string;
  name: string;
  provider: string | null;
  currency: string;
  firstAmount: number;
  firstDate: string;
  latestAmount: number;
  latestDate: string;
  increaseMinor: number;
  pctChange: number;
}

export interface AnalyticsPageData {
  currency: string;
  timeZone: string;
  allSubsCount: number;
  totalsCount: number;
  otherCurrencies: string[];
  fxAsOfLabel: string | null;
  actualsPreferred: { month: string; label: string; totalMinor: number }[];
  actualsTotal12: number;
  actualsLastMonth: number;
  actualsDeltaPct: number | null;
  monthlyRunRate: number;
  yearlyRunRate: number;
  avgMonthlyPerSub: number;
  categoryRows: { name: string; color: string; monthlyMinor: number; yearlyMinor: number; count: number; share: number }[];
  yearlyRows: YearlyRow[];
  priceIncreases: PriceIncreaseRow[];
  growthData: { month: string; label: string; created: number; cumulative: number }[];
  otherCurrencyRows: { code: string; count: number; monthly: number; actuals: number }[];
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function datePartsInTz(timeZone: string, instant: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { year: get("year"), month: get("month"), day: get("day") };
}

function monthKeyInTz(timeZone: string, instant: Date) {
  const p = datePartsInTz(timeZone, instant);
  return `${p.year}-${pad(p.month)}`;
}

function tzOffsetMs(timeZone: string, instant: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const asUTC = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUTC - Math.floor(instant.getTime() / 1000) * 1000;
}

function zonedMidnightUtc(timeZone: string, year: number, monthIdx: number, day: number): Date {
  const guess = Date.UTC(year, monthIdx, day);
  let utc = guess - tzOffsetMs(timeZone, new Date(guess));
  utc = guess - tzOffsetMs(timeZone, new Date(utc));
  return new Date(utc);
}

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function monthLabel(key: string) {
  const [y, m] = key.split("-").map(Number);
  return `${MONTH_SHORT[m - 1]} ${String(y).slice(2)}`;
}

export async function getAnalyticsData(userId: string): Promise<AnalyticsPageData> {

  const prefs = await getPreferences(userId);
  const currency = prefs.currency;
  const timeZone = prefs.timezone;
  const now = new Date();

  const [allSubs, charges, priceHistory] = await Promise.all([
    listSubscriptions(userId, { includeArchived: true }, now),
    prisma.charge.findMany({
      where: { userId: userId },
      orderBy: { chargedAt: "asc" },
      select: { amountMinor: true, currency: true, chargedAt: true },
    }),
    prisma.priceHistory.findMany({
      where: { userId: userId },
      orderBy: { effectiveAt: "asc" },
      select: { subscriptionId: true, amountMinor: true, effectiveAt: true },
    }),
  ]);

  const live = allSubs.filter((s) => !s.archivedAt && (s.status === "ACTIVE" || s.status === "TRIAL"));
  const inCurrency = live.filter((s) => s.currency === currency);
  let otherCurrencies = [...new Set(live.filter((s) => s.currency !== currency).map((s) => s.currency))].sort();

  // ---- Currency conversion (same contract as the dashboard) ----------------
  // When a rate exists for every foreign currency in play, run-rate,
  // actuals, category and per-subscription tables are all converted into
  // the preferred currency and otherCurrencies is reported empty, so the
  // "tracked separately" notes and card disappear. When any rate is missing,
  // everything below renders exactly as before. Price increases stay in
  // each subscription's own currency by design (they never mix currencies).
  let conversion: { fx: FxRates; subs: typeof live } | null = null;
  try {
    const neededSymbols = [
      ...new Set(
        [...live.map((s) => s.currency), ...charges.map((c) => c.currency)].filter((c) => c !== currency),
      ),
    ];
    if (neededSymbols.length > 0) {
      const fx = await loadFxRates(currency);
      if (fx && neededSymbols.every((sym) => fx.rates[sym] !== undefined)) {
        const conv = (minor: number, from: string) =>
          from === currency ? minor : convertMinor(minor, from, currency, fx.rates[from]);
        conversion = {
          fx,
          subs: live.map((sub) => ({
            ...sub,
            currency,
            amountMinor: conv(sub.amountMinor, sub.currency),
            monthlyMinor: conv(sub.monthlyMinor, sub.currency),
            yearlyMinor: conv(sub.yearlyMinor, sub.currency),
          })),
        };
        otherCurrencies = [];
      }
    }
  } catch {
    conversion = null;
  }
  const totalsSource = conversion?.subs ?? inCurrency;

  if (allSubs.length === 0) {
    return {
      currency,
      timeZone,
      allSubsCount: 0,
      totalsCount: 0,
      otherCurrencies: [] as string[],
      fxAsOfLabel: null as string | null,
      actualsPreferred: [] as { month: string; label: string; totalMinor: number }[],
      actualsTotal12: 0,
      actualsLastMonth: 0,
      actualsDeltaPct: null as number | null,
      monthlyRunRate: 0,
      yearlyRunRate: 0,
      avgMonthlyPerSub: 0,
      categoryRows: [] as { name: string; color: string; monthlyMinor: number; yearlyMinor: number; count: number; share: number }[],
      yearlyRows: [] as YearlyRow[],
      priceIncreases: [] as PriceIncreaseRow[],
      growthData: [] as { month: string; label: string; created: number; cumulative: number }[],
      otherCurrencyRows: [] as { code: string; count: number; monthly: number; actuals: number }[],
    };
  }

  // ---- Last-12-months window (calendar months in the user's timezone) -----
  const nowParts = datePartsInTz(timeZone, now);
  const monthKeys: string[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(nowParts.year, nowParts.month - 1 - i, 1));
    monthKeys.push(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`);
  }
  const windowStartParts = monthKeys[0].split("-").map(Number);
  const windowStart = zonedMidnightUtc(timeZone, windowStartParts[0], windowStartParts[1] - 1, 1);

  // Actuals per currency per month.
  const actualsByCurrency = new Map<string, Map<string, number>>();
  for (const charge of charges) {
    if (charge.chargedAt < windowStart) continue;
    const key = monthKeyInTz(timeZone, charge.chargedAt);
    let months = actualsByCurrency.get(charge.currency);
    if (!months) {
      months = new Map(monthKeys.map((k) => [k, 0]));
      actualsByCurrency.set(charge.currency, months);
    }
    if (months.has(key)) months.set(key, (months.get(key) ?? 0) + charge.amountMinor);
  }
  const actualsPreferred = monthKeys.map((key) => ({
    month: key,
    label: monthLabel(key),
    totalMinor: conversion
      ? [...actualsByCurrency.entries()].reduce(
          (sum, [code, months]) =>
            sum +
            (code === currency
              ? (months.get(key) ?? 0)
              : convertMinor(months.get(key) ?? 0, code, currency, conversion.fx.rates[code])),
          0,
        )
      : (actualsByCurrency.get(currency)?.get(key) ?? 0),
  }));
  const actualsTotal12 = actualsPreferred.reduce((s, r) => s + r.totalMinor, 0);
  const actualsLastMonth = actualsPreferred[actualsPreferred.length - 2]?.totalMinor ?? 0;
  const actualsPrevMonth = actualsPreferred[actualsPreferred.length - 3]?.totalMinor ?? 0;
  const actualsDeltaPct =
    actualsPrevMonth > 0 ? ((actualsLastMonth - actualsPrevMonth) / actualsPrevMonth) * 100 : null;

  // ---- Run-rate (normalized estimates, preferred currency) ------------------
  const monthlyRunRate = totalsSource.reduce((s, sub) => s + sub.monthlyMinor, 0);
  const yearlyRunRate = totalsSource.reduce((s, sub) => s + sub.yearlyMinor, 0);
  const avgMonthlyPerSub = totalsSource.length > 0 ? Math.round(monthlyRunRate / totalsSource.length) : 0;

  // ---- Category table (normalized estimates) --------------------------------
  const catMap = new Map<string, { name: string; color: string; monthlyMinor: number; yearlyMinor: number; count: number }>();
  for (const sub of totalsSource) {
    const key = sub.categoryId ?? "__none";
    const entry = catMap.get(key) ?? {
      name: sub.category?.name ?? "Uncategorized",
      color: sub.category?.color ?? "#78716c",
      monthlyMinor: 0,
      yearlyMinor: 0,
      count: 0,
    };
    entry.monthlyMinor += sub.monthlyMinor;
    entry.yearlyMinor += sub.yearlyMinor;
    entry.count += 1;
    catMap.set(key, entry);
  }
  const categoryRows = [...catMap.values()]
    .map((e) => ({ ...e, share: monthlyRunRate > 0 ? e.monthlyMinor / monthlyRunRate : 0 }))
    .sort((a, b) => b.monthlyMinor - a.monthlyMinor);

  // ---- Per-subscription yearly table (sortable; preferred currency) --------
  const yearlyRows: YearlyRow[] = totalsSource.map((sub) => ({
    id: sub.id,
    name: sub.name,
    provider: sub.provider,
    intervalLabel: describeInterval(sub.intervalCount, sub.intervalUnit),
    amountMinor: sub.amountMinor,
    currency: sub.currency,
    monthlyMinor: sub.monthlyMinor,
    yearlyMinor: sub.yearlyMinor,
  }));

  // ---- Price increases (each in the subscription&apos;s own currency) -----------
  const historyBySub = new Map<string, { amountMinor: number; effectiveAt: Date }[]>();
  for (const point of priceHistory) {
    const list = historyBySub.get(point.subscriptionId) ?? [];
    list.push({ amountMinor: point.amountMinor, effectiveAt: point.effectiveAt });
    historyBySub.set(point.subscriptionId, list);
  }
  const subById = new Map(allSubs.map((s) => [s.id, s]));
  const priceIncreases = [...historyBySub.entries()]
    .flatMap(([subId, points]) => {
      if (points.length < 2) return [];
      const first = points[0];
      const latest = points[points.length - 1];
      const sub = subById.get(subId);
      if (!sub || latest.amountMinor <= first.amountMinor || first.amountMinor <= 0) return [];
      const increase = latest.amountMinor - first.amountMinor;
      return [
        {
          sub,
          first,
          latest,
          increaseMinor: increase,
          pctChange: (increase / first.amountMinor) * 100,
        },
      ];
    })
    .sort((a, b) => b.pctChange - a.pctChange);

  // ---- Growth: created per month + cumulative (all subs incl. archived) ---
  const createdByMonth = new Map(monthKeys.map((k) => [k, 0]));
  for (const sub of allSubs) {
    const key = monthKeyInTz(timeZone, sub.createdAt);
    if (createdByMonth.has(key)) createdByMonth.set(key, (createdByMonth.get(key) ?? 0) + 1);
  }
  const beforeWindow = allSubs.filter((s) => s.createdAt < windowStart).length;
  let running = beforeWindow;
  const growthData = monthKeys.map((key) => {
    const created = createdByMonth.get(key) ?? 0;
    running += created;
    return { month: key, label: monthLabel(key), created, cumulative: running };
  });

  const otherCurrencyRows = otherCurrencies.map((code) => {
    const subsIn = live.filter((s) => s.currency === code);
    return {
      code,
      count: subsIn.length,
      monthly: subsIn.reduce((s, sub) => s + sub.monthlyMinor, 0),
      actuals: monthKeys.reduce((sum, k) => sum + (actualsByCurrency.get(code)?.get(k) ?? 0), 0),
    };
  });

  return {
    currency,
    timeZone,
    allSubsCount: allSubs.length,
    totalsCount: totalsSource.length,
    otherCurrencies,
    fxAsOfLabel: conversion
      ? conversion.fx.fetchedAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      : null,
    actualsPreferred,
    actualsTotal12,
    actualsLastMonth,
    actualsDeltaPct,
    monthlyRunRate,
    yearlyRunRate,
    avgMonthlyPerSub,
    categoryRows,
    yearlyRows,
    priceIncreases: priceIncreases.map(({ sub, first, latest, increaseMinor, pctChange }) => ({
      id: sub.id,
      name: sub.name,
      provider: sub.provider,
      currency: sub.currency,
      firstAmount: first.amountMinor,
      firstDate: first.effectiveAt.toISOString().slice(0, 10),
      latestAmount: latest.amountMinor,
      latestDate: latest.effectiveAt.toISOString().slice(0, 10),
      increaseMinor,
      pctChange,
    })),
    growthData,
    otherCurrencyRows,
  };

}
