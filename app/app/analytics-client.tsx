"use client";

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
import { YearlyCostTable } from "@/components/analytics/yearly-table";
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
import { formatMoney } from "@/lib/money";
import { useQuery } from "@tanstack/react-query";
import { getAnalyticsPageData } from "./query-actions";
import { AppPageSkeleton } from "@/components/app-page-skeleton";



export function AnalyticsClient() {
  const {
    data: payload,
    isPending,
    isError,
    refetch,
  } = useQuery({ queryKey: ["analytics"], queryFn: getAnalyticsPageData });
  if (isPending) return <AppPageSkeleton />;
  if (isError || !payload) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">Couldn&apos;t load analytics.</p>
        <Button onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }
  const {
    currency,
    timeZone,
    actualsPreferred,
    actualsTotal12,
    actualsLastMonth,
    actualsDeltaPct,
    monthlyRunRate,
    yearlyRunRate,
    avgMonthlyPerSub,
    categoryRows,
    yearlyRows,
    priceIncreases,
    growthData,
    otherCurrencies,
    fxAsOfLabel,
    otherCurrencyRows,
  } = payload;
  const totalsCount = payload.totalsCount;
  if (payload.allSubsCount === 0) {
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
  return (
    <div className="space-y-6">
      <PageHeader
        icon={ChartLine}
        title="Analytics"
        description={`Actual recorded charges vs normalized run-rate estimates, in ${currency}. Months are calendar months in ${timeZone}.${
          otherCurrencies.length > 0
            ? ` Subscriptions in ${otherCurrencies.join(", ")} are listed separately below and never mixed into these totals.`
            : fxAsOfLabel
              ? ` All currencies converted at rates from ${fxAsOfLabel}.`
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
              Estimate across {totalsCount} live subscription{totalsCount === 1 ? "" : "s"} in {currency}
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
              {priceIncreases.map(({ id, name, provider, currency: subCurrency, firstAmount, firstDate, latestAmount, latestDate, increaseMinor, pctChange }) => (
                <li key={id}>
                  <Link
                    href={`/app/subscriptions/${id}`}
                    className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/60"
                  >
                    <ProviderChip name={provider ?? name} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {formatMoney(firstAmount, subCurrency)} on {" "}
                        {firstDate} →{" "}
                        {formatMoney(latestAmount, subCurrency)} on {" "}
                        {latestDate}
                      </span>
                    </span>
                    <span className="text-right">
                      <Badge variant="destructive">+{pctChange.toFixed(pctChange >= 10 ? 0 : 1)}%</Badge>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        +{formatMoney(increaseMinor, subCurrency)} / period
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
              {otherCurrencyRows.map(({ code, count, monthly, actuals }) => {
                return (
                  <li key={code} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="font-medium">{code}</span>
                    <span className="text-muted-foreground">
                      {count} live · run-rate {formatMoney(monthly, code)}/mo · actuals (12 mo){" "}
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
