import { prisma } from "../db";
import { projectChargesFor } from "../billing-adapter";
import { convertMinor, loadFxRates, type FxRates } from "./fx";
import { getPreferences } from "./preferences";
import { listSubscriptions, type SubscriptionView } from "./subscriptions";

/**
 * Dashboard aggregates — every number is computed from live database rows and
 * the billing engine. Mixed-currency accounts: headline totals use the user's
 * preferred currency; other currencies are reported separately, never summed
 * together (no FX rates are available, and inventing them would be wrong).
 */

export interface UpcomingPayment {
  subscription: SubscriptionView;
  date: Date;
  daysUntil: number;
  amountMinor: number;
  currency: string;
}

export interface DashboardData {
  currency: string;
  otherCurrencies: string[];
  monthlyTotalMinor: number;
  yearlyTotalMinor: number;
  previousMonthTotalMinor: number;
  activeCount: number;
  trialCount: number;
  totalCount: number;
  dueNext7DaysMinor: number;
  upcoming: UpcomingPayment[];
  trialsEnding: { subscription: SubscriptionView; daysLeft: number }[];
  categoryBreakdown: { categoryId: string | null; name: string; color: string; monthlyMinor: number; share: number }[];
  trend: { month: string; totalMinor: number }[];
  mostExpensive: SubscriptionView[];
  recentActivity: { id: string; action: string; entityType: string | null; createdAt: Date; metaJson: unknown }[];
  /** When totals were converted, the rates' fetch date; null otherwise. */
  fxAsOf: Date | null;
}

function monthKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export async function getDashboardData(userId: string, now: Date = new Date()): Promise<DashboardData> {
  const prefs = await getPreferences(userId);
  const currency = prefs.currency;
  // Subscriptions, charges, and activity are independent reads — run them
  // concurrently instead of stacking a database roundtrip each.
  const [subs, charges, recentActivity] = await Promise.all([
    listSubscriptions(userId, { includeArchived: false }, now),
    // All currencies: the converted path needs foreign-currency charges too;
    // the fallback path filters back down to the preferred currency.
    prisma.charge.findMany({
      where: { userId, chargedAt: { gte: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)) } },
      orderBy: { chargedAt: "asc" },
    }),
    prisma.activityLog.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, action: true, entityType: true, createdAt: true, metaJson: true },
    }),
  ]);
  const live = subs.filter((s) => s.status === "ACTIVE" || s.status === "TRIAL");
  const inCurrency = live.filter((s) => s.currency === currency);
  const otherCurrencies = [...new Set(live.filter((s) => s.currency !== currency).map((s) => s.currency))];

  // ---- Currency conversion -------------------------------------------------
  // When a rate exists for every foreign currency in play (live subs and
  // charges), totals below are computed from converted values and
  // otherCurrencies is reported empty, so the "tracked separately" notes
  // disappear. When any rate is missing — provider down with no cache, a
  // symbol the provider doesn't list — conversion stays null and the page
  // renders exactly as before (preferred-currency-only + the note). The
  // conversion block never throws into the page.
  let conversion: { fx: FxRates; subs: SubscriptionView[] } | null = null;
  try {
    const neededSymbols = [
      ...new Set(
        [...live.map((s) => s.currency), ...charges.map((c) => c.currency)].filter((c) => c !== currency),
      ),
    ];
    if (neededSymbols.length > 0) {
      const fx = await loadFxRates(currency);
      if (fx && neededSymbols.every((sym) => fx.rates[sym] !== undefined)) {
        conversion = {
          fx,
          subs: live.map((sub) => ({
            ...sub,
            monthlyMinor:
              sub.currency === currency
                ? sub.monthlyMinor
                : convertMinor(sub.monthlyMinor, sub.currency, currency, fx.rates[sub.currency]),
            yearlyMinor:
              sub.currency === currency
                ? sub.yearlyMinor
                : convertMinor(sub.yearlyMinor, sub.currency, currency, fx.rates[sub.currency]),
          })),
        };
      }
    }
  } catch {
    conversion = null;
  }
  const totalsSource = conversion?.subs ?? inCurrency;

  const monthlyTotalMinor = totalsSource.reduce((sum, s) => sum + s.monthlyMinor, 0);
  const yearlyTotalMinor = totalsSource.reduce((sum, s) => sum + s.yearlyMinor, 0);

  // Previous-period comparison: what last month's recorded charges totalled
  // in the preferred currency (actuals, not projections). Converted when
  // conversion is active, preferred-currency-only otherwise.
  const trendCharges = conversion
    ? charges.map((c) => ({
        chargedAt: c.chargedAt,
        amountMinor:
          c.currency === currency
            ? c.amountMinor
            : convertMinor(c.amountMinor, c.currency, currency, conversion.fx.rates[c.currency]),
      }))
    : charges.filter((c) => c.currency === currency);
  const trendMap = new Map<string, number>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    trendMap.set(monthKey(d), 0);
  }
  for (const charge of trendCharges) {
    const key = monthKey(charge.chargedAt);
    if (trendMap.has(key)) trendMap.set(key, (trendMap.get(key) ?? 0) + charge.amountMinor);
  }
  const trend = [...trendMap.entries()].map(([month, totalMinor]) => ({ month, totalMinor }));
  const previousMonthTotalMinor = trend.length >= 2 ? trend[trend.length - 2].totalMinor : 0;

  // Upcoming payments across all currencies for the next 30 days.
  const in30Days = new Date(now.getTime() + 30 * 86_400_000);
  const upcoming: UpcomingPayment[] = [];
  for (const sub of live) {
    for (const charge of projectChargesFor(sub, now, in30Days)) {
      upcoming.push({
        subscription: sub,
        date: charge.date,
        daysUntil: Math.max(0, Math.round((charge.date.getTime() - now.getTime()) / 86_400_000)),
        amountMinor: charge.amountMinor,
        currency: sub.currency,
      });
    }
  }
  upcoming.sort((a, b) => a.date.getTime() - b.date.getTime());

  const dueNext7DaysMinor = conversion
    ? upcoming
        .filter((u) => u.daysUntil <= 7)
        .reduce(
          (sum, u) =>
            sum +
            (u.currency === currency
              ? u.amountMinor
              : convertMinor(u.amountMinor, u.currency, currency, conversion.fx.rates[u.currency])),
          0,
        )
    : upcoming
        .filter((u) => u.daysUntil <= 7 && u.currency === currency)
        .reduce((sum, u) => sum + u.amountMinor, 0);

  const trialsEnding = live
    .filter((s) => s.status === "TRIAL" && s.trialEndsAt && s.trialEndsAt >= now)
    .map((s) => ({
      subscription: s,
      daysLeft: Math.ceil((s.trialEndsAt!.getTime() - now.getTime()) / 86_400_000),
    }))
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .slice(0, 5);

  const breakdownMap = new Map<string, { categoryId: string | null; name: string; color: string; monthlyMinor: number }>();
  for (const sub of totalsSource) {
    const key = sub.categoryId ?? "__none";
    const entry = breakdownMap.get(key) ?? {
      categoryId: sub.categoryId,
      name: sub.category?.name ?? "Uncategorized",
      color: sub.category?.color ?? "#78716c",
      monthlyMinor: 0,
    };
    entry.monthlyMinor += sub.monthlyMinor;
    breakdownMap.set(key, entry);
  }
  const categoryBreakdown = [...breakdownMap.values()]
    .map((entry) => ({
      ...entry,
      share: monthlyTotalMinor > 0 ? entry.monthlyMinor / monthlyTotalMinor : 0,
    }))
    .sort((a, b) => b.monthlyMinor - a.monthlyMinor);

  const mostExpensive = [...totalsSource].sort((a, b) => b.monthlyMinor - a.monthlyMinor).slice(0, 5);

  return {
    currency,
    otherCurrencies: conversion ? [] : otherCurrencies,
    monthlyTotalMinor,
    yearlyTotalMinor,
    previousMonthTotalMinor,
    activeCount: live.filter((s) => s.status === "ACTIVE").length,
    trialCount: live.filter((s) => s.status === "TRIAL").length,
    totalCount: subs.length,
    dueNext7DaysMinor,
    upcoming: upcoming.slice(0, 8),
    trialsEnding,
    categoryBreakdown,
    trend,
    mostExpensive,
    recentActivity,
    fxAsOf: conversion ? conversion.fx.fetchedAt : null,
  };
}
