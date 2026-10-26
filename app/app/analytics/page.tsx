import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  ChartLine,
  ChartPie,
  Globe,
  ReceiptText,
  TrendingUp,
  Wallet,
} from "@/components/icons";
import { ActualsChart } from "@/components/analytics/actuals-chart";
import { GrowthChart } from "@/components/analytics/growth-chart";
import { YearlyCostTable, type YearlyRow } from "@/components/analytics/yearly-table";
import { AnimatedMoney, Float } from "@/components/motion-primitives";
import { PageHeader } from "@/components/page-header";
import { ProviderChip } from "@/components/provider-chip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CardHeading } from "@/components/signature";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { describeInterval } from "@/lib/billing-adapter";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { getPreferences } from "@/lib/services/preferences";
import { convertMinor, loadFxRates, type FxRates } from "@/lib/services/fx";
import { listSubscriptions } from "@/lib/services/subscriptions";

export const metadata = { title: "Analytics" };

/**
 * Months on this page are calendar months in the user's timezone
 * (preferences.timezone): recorded Charge instants are bucketed with
 * Intl.DateTimeFormat parts in that zone, and the 12-month window starts at
 * local midnight on the 1st of the oldest month. Currency discipline mirrors
 * the dashboard: the preferred currency gets the full breakdown, other
 * currencies are reported separately and never summed into it.
 */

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

export default async function AnalyticsPage() {
  const user = await requireUser();
  const prefs = await getPreferences(user.id);
  const currency = prefs.currency;
  const timeZone = prefs.timezone;
  const now = new Date();

  const [allSubs, charges, priceHistory] = await Promise.all([
    listSubscriptions(user.id, { includeArchived: true }, now),
    prisma.charge.findMany({
      where: { userId: user.id },
      orderBy: { chargedAt: "asc" },
      select: { amountMinor: true, currency: true, chargedAt: true },
    }),
    prisma.priceHistory.findMany({
      where: { userId: user.id },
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
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <Float className="mx-auto mb-5 w-fit" amplitude={4} duration={5}>
          <span className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <BarChart3 className="size-8" />
          </span>
        </Float>
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.02em] sm:text-3xl">Analytics</h1>
        <p className="mt-2 leading-relaxed text-muted-foreground">
          Add a subscription and record charges, and this page will break down your actual spending,
          run-rate and price history.
        </p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/app/subscriptions?new=1">Add your first subscription</Link>
        </Button>
      </div>
    );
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

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ChartLine}
        title="Analytics"
        description={`Actual recorded charges vs normalized run-rate estimates, in ${currency}. Months are calendar months in ${timeZone}.${
          otherCurrencies.length > 0
            ? ` Subscriptions in ${otherCurrencies.join(", ")} are listed separately below and never mixed into these totals.`
            : conversion
              ? ` All currencies converted at rates from ${conversion.fx.fetchedAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}.`
              : ""
        }`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Monthly run-rate</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Wallet className="size-5" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="font-display text-[32px] leading-none font-semibold tracking-[-0.02em] tabular-nums">
              <AnimatedMoney minor={monthlyRunRate} currency={currency} />
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Estimate: live subscriptions normalized to a monthly cost
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-start justify-between pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Yearly run-rate</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <TrendingUp className="size-5" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="font-display text-[32px] leading-none font-semibold tracking-[-0.02em] tabular-nums">
              <AnimatedMoney minor={yearlyRunRate} currency={currency} />
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Estimate across {totalsSource.length} live subscription{totalsSource.length === 1 ? "" : "s"} in {currency}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-start justify-between pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Actual spend, last 12 months</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ReceiptText className="size-5" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="font-display text-[32px] leading-none font-semibold tracking-[-0.02em] tabular-nums">
              <AnimatedMoney minor={actualsTotal12} currency={currency} />
            </p>
            <p className="mt-2 text-xs text-muted-foreground">Recorded charges only — no projections</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-start justify-between pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg per subscription</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BarChart3 className="size-5" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="font-display text-[32px] leading-none font-semibold tracking-[-0.02em] tabular-nums">
              <AnimatedMoney minor={avgMonthlyPerSub} currency={currency} />
              <span className="text-sm font-normal text-muted-foreground"> /mo</span>
            </p>
            <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
              {actualsDeltaPct === null ? (
                <>Last full month actuals: {formatMoney(actualsLastMonth, currency)}</>
              ) : (
                <>
                  {actualsDeltaPct >= 0 ? (
                    <ArrowUpRight className="size-3.5 text-destructive" />
                  ) : (
                    <ArrowDownRight className="size-3.5 text-primary" />
                  )}
                  Actuals {actualsDeltaPct >= 0 ? "up" : "down"} {Math.abs(actualsDeltaPct).toFixed(0)}%
                  vs the month before
                </>
              )}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardHeading
              icon={ChartLine}
              title="Actual charges — last 12 months"
              description={`Recorded charges in ${currency}, grouped by month. These are actuals, not estimates.`}
            />
          </CardHeader>
          <CardContent>
            {actualsTotal12 === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No charges recorded in the last 12 months. Record a charge from a subscription&apos;s
                detail page and it will show up here.
              </p>
            ) : (
              <ActualsChart data={actualsPreferred} currency={currency} />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardHeading
              icon={TrendingUp}
              title="Subscription growth"
              description="New subscriptions added per month, and the running total tracked (including archived)."
            />
          </CardHeader>
          <CardContent>
            <GrowthChart data={growthData} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardHeading
            icon={ChartPie}
            title="Spend by category"
            description={`Normalized monthly/yearly estimates for live subscriptions in ${currency}.`}
          />
        </CardHeader>
        <CardContent>
          {categoryRows.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No live subscriptions in {currency} yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Subscriptions</TableHead>
                  <TableHead className="text-right">Monthly (est.)</TableHead>
                  <TableHead className="text-right">Yearly (est.)</TableHead>
                  <TableHead className="text-right">Share</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categoryRows.map((row) => (
                  <TableRow key={row.name}>
                    <TableCell>
                      <span className="flex items-center gap-2">
                        <span className="size-2.5 rounded-sm" style={{ backgroundColor: row.color }} />
                        <span className="font-medium">{row.name}</span>
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{row.count}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatMoney(row.monthlyMinor, currency)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatMoney(row.yearlyMinor, currency)}</TableCell>
                    <TableCell className="text-right tabular-nums">{Math.round(row.share * 100)}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardHeading
            icon={ReceiptText}
            title="Cost per subscription"
            description={`Live subscriptions in ${currency}, normalized across billing intervals. Click a column to sort; yearly cost is the default.`}
          />
        </CardHeader>
        <CardContent>
          <YearlyCostTable rows={yearlyRows} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardHeading
            icon={TrendingUp}
            tone="destructive"
            title="Price increases"
            description="Subscriptions whose latest recorded price is higher than their first. Amounts are per billing period, each in the subscription's own currency."
          />
        </CardHeader>
        <CardContent>
          {priceIncreases.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No price increases recorded — every tracked price is at or below where it started.
            </p>
          ) : (
            <ul className="divide-y">
              {priceIncreases.map(({ sub, first, latest, increaseMinor, pctChange }) => (
                <li key={sub.id}>
                  <Link
                    href={`/app/subscriptions/${sub.id}`}
                    className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/60"
                  >
                    <ProviderChip name={sub.provider ?? sub.name} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{sub.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {formatMoney(first.amountMinor, sub.currency)} on{" "}
                        {first.effectiveAt.toISOString().slice(0, 10)} →{" "}
                        {formatMoney(latest.amountMinor, sub.currency)} on{" "}
                        {latest.effectiveAt.toISOString().slice(0, 10)}
                      </span>
                    </span>
                    <span className="text-right">
                      <Badge variant="destructive">+{pctChange.toFixed(pctChange >= 10 ? 0 : 1)}%</Badge>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        +{formatMoney(increaseMinor, sub.currency)} / period
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {otherCurrencies.length > 0 && (
        <Card>
          <CardHeader>
            <CardHeading
              icon={Globe}
              title="Other currencies"
              description={`Tracked separately — never summed into the ${currency} figures above.`}
            />
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {otherCurrencies.map((code) => {
                const subsIn = live.filter((s) => s.currency === code);
                const monthly = subsIn.reduce((s, sub) => s + sub.monthlyMinor, 0);
                const actuals = monthKeys.reduce(
                  (sum, k) => sum + (actualsByCurrency.get(code)?.get(k) ?? 0),
                  0,
                );
                return (
                  <li key={code} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="font-medium">{code}</span>
                    <span className="text-muted-foreground">
                      {subsIn.length} live · run-rate {formatMoney(monthly, code)}/mo · actuals (12 mo){" "}
                      {formatMoney(actuals, code)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
