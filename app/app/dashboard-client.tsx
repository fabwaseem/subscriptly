"use client";

import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  ChartLine,
  ChartPie,
  CircleAlert,
  Clock,
  ReceiptText,
  Sparkles,
  TrendingUp,
  Wallet,
} from "@/components/icons";
import { CategoryDonut } from "@/components/charts/category-donut";
import { SpendingTrendChart } from "@/components/charts/spending-trend";
import { Aurora, DashboardHero } from "@/components/dashboard/hero";
import { GettingStarted } from "@/components/dashboard/getting-started";
import { CountdownCard } from "@/components/dashboard/countdown-card";
import { RenewalsList } from "@/components/dashboard/renewals-list";
import { StaggerGroup, StaggerItem } from "@/components/dashboard/reveal";
import { Reveal } from "@/components/marketing/reveal";
import { AnimatedCount, AnimatedMoney, Float } from "@/components/motion-primitives";
import { ProviderChip } from "@/components/provider-chip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { CardHeading, IconTile } from "@/components/signature";
import { formatMoney } from "@/lib/money";
import { useQuery } from "@tanstack/react-query";
import { getDashboardPageData } from "./query-actions";
import { AppPageSkeleton } from "@/components/app-page-skeleton";





export function DashboardClient() {
  const {
    data: payload,
    isPending,
    isError,
    refetch,
  } = useQuery({ queryKey: ["dashboard"], queryFn: getDashboardPageData });
  if (isPending) return <AppPageSkeleton />;
  if (isError || !payload) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">Couldn&apos;t load the dashboard.</p>
        <Button onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }
  const { dateLine, greeting, firstName } = payload;
  const cur = payload.cur;
  const oneTime = payload.oneTime;
  const data = {
    currency: payload.cur,
    monthlyTotalMinor: payload.monthlyTotalMinor,
    yearlyTotalMinor: payload.yearlyTotalMinor,
    previousMonthTotalMinor: payload.previousMonthTotalMinor,
    dueNext7DaysMinor: payload.dueNext7DaysMinor,
    activeCount: payload.activeCount,
    trialCount: payload.trialCount,
    totalCount: payload.totalCount,
    otherCurrencies: payload.otherCurrencies,
    trend: payload.trend,
    categoryBreakdown: payload.categoryBreakdown,
    mostExpensive: payload.mostExpensive,
    trialsEnding: payload.trialsEnding,
    recentActivity: payload.recentActivity,
  };
  const fxAsOf = payload.fxAsOf ? new Date(payload.fxAsOf) : null;

  if (data.totalCount === 0) {

    return (
      <div className="space-y-4">
        <section className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-raised">
          <Aurora />
          <div className="relative z-10 px-6 py-12 sm:px-10 sm:py-16">
            <div className="text-center">
              <Float className="mx-auto mb-5 w-fit" amplitude={4} duration={5}>
                <span className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Sparkles className="size-8" />
                </span>
              </Float>
              <p className="text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
                {dateLine}
              </p>
              <h1 className="mx-auto mt-2 max-w-lg font-display text-[32px] leading-[1.08] font-semibold tracking-[-0.02em] sm:text-[40px]">
                {greeting}
                {firstName ? `, ${firstName}` : ""} — welcome to Subscriptly
              </h1>
              <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted-foreground">
                Two quick steps and Subscriptly starts watching every renewal for you.
              </p>
            </div>

            <div className="mx-auto mt-10 max-w-xl text-left">
              <GettingStarted
                hasPaymentMethod={payload.hasPaymentMethod}
                paymentMethodLabel={payload.paymentMethodLabel}
              />
            </div>
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: ChartLine,
              title: "Spending trend",
              text: "Six months of recorded charges, charted the moment your renewals start landing.",
            },
            {
              icon: CalendarClock,
              title: "Renewal countdown",
              text: "A live countdown ring for whatever is due next — no more surprise charges.",
            },
            {
              icon: ChartPie,
              title: "Category breakdown",
              text: "Where the money goes, category by category, normalized every month.",
            },
          ].map((tile) => (
            <div
              key={tile.title}
              className="rounded-2xl border border-dashed border-border bg-card/60 p-5"
            >
              <IconTile icon={tile.icon} />
              <p className="mt-3 font-display text-base font-semibold">{tile.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{tile.text}</p>
            </div>
          ))}
        </div>
        <p className="pt-1 text-center text-xs text-muted-foreground">
          Tip: default categories are already set up. You can rename them under Categories.
        </p>
      </div>
    );
  }

  const nextRenewal = payload.nextRenewal;
  const renewalItems = payload.renewalItems;
  const dueIn7Count = payload.dueIn7Count;

  return (
    <div className="space-y-4 sm:space-y-6">
      <DashboardHero
        greeting={greeting}
        firstName={firstName}
        dateLine={dateLine}
        monthlyMinor={data.monthlyTotalMinor}
        currency={cur}
        previousMonthMinor={data.previousMonthTotalMinor}
        otherCurrencies={data.otherCurrencies}
        fxAsOf={fxAsOf}
        nextCharge={payload.nextCharge}
      />

      <StaggerGroup className="grid items-stretch gap-4 lg:grid-cols-3">
        <StaggerItem className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardHeading
                icon={ChartLine}
                title="Spending trend"
                description="Actual recorded charges per month (last 6 months)"
              />
            </CardHeader>
            <CardContent>
              <SpendingTrendChart data={data.trend} currency={cur} />
            </CardContent>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <CountdownCard next={nextRenewal} />
        </StaggerItem>

        <StaggerItem>
          <Card className="h-full">
            <CardHeader>
              <CardHeading
                icon={ChartPie}
                title="Spend by category"
                description="Normalized monthly cost"
              />
            </CardHeader>
            <CardContent>
              {data.categoryBreakdown.length > 0 ? (
                <>
                  <CategoryDonut data={data.categoryBreakdown} currency={cur} />
                  <ul className="mt-2 space-y-1.5">
                    {data.categoryBreakdown.slice(0, 5).map((entry) => (
                      <li key={entry.name} className="flex items-center gap-2 text-sm">
                        <span
                          className="size-2.5 rounded-sm"
                          style={{ backgroundColor: entry.color }}
                        />
                        <span className="flex-1 truncate">{entry.name}</span>
                        <span className="font-medium tabular-nums">
                          {formatMoney(entry.monthlyMinor, cur)}
                        </span>
                        <span className="w-10 text-right text-xs text-muted-foreground">
                          {Math.round(entry.share * 100)}%
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  No categorized spending yet.
                </p>
              )}
            </CardContent>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card className="h-full">
            <CardContent className="flex h-full flex-col justify-between gap-5 py-1">
              <div className="flex items-center gap-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <TrendingUp className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">Yearly estimate</p>
                  <p className="font-display text-[24px] leading-tight font-semibold tracking-[-0.02em] tabular-nums">
                    <AnimatedMoney minor={data.yearlyTotalMinor} currency={cur} />
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3.5 border-t border-border pt-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ReceiptText className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">Active subscriptions</p>
                  <p className="font-display text-[24px] leading-tight font-semibold tracking-[-0.02em] tabular-nums">
                    <AnimatedCount value={data.activeCount} />
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {data.trialCount > 0
                      ? `${data.trialCount} on free trial`
                      : `${data.totalCount} tracked in total`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3.5 border-t border-border pt-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <CalendarClock className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">Due in next 7 days</p>
                  <p className="font-display text-[24px] leading-tight font-semibold tracking-[-0.02em] tabular-nums">
                    <AnimatedMoney minor={data.dueNext7DaysMinor} currency={cur} />
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {dueIn7Count} payment{dueIn7Count === 1 ? "" : "s"} coming up
                  </p>
                </div>
              </div>
              <Link
                href="/app/payments"
                className="flex items-center gap-3.5 border-t border-border pt-5 transition-colors hover:text-foreground"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Wallet className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">One-time this month</p>
                  <p className="font-display text-[24px] leading-tight font-semibold tracking-[-0.02em] tabular-nums">
                    <AnimatedMoney minor={oneTime.thisMonthMinor} currency={cur} />
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {oneTime.thisMonthCount} one-off charge{oneTime.thisMonthCount === 1 ? "" : "s"} — view all
                  </p>
                </div>
              </Link>
            </CardContent>
          </Card>
        </StaggerItem>
      </StaggerGroup>

      <div className="grid gap-4 lg:grid-cols-3">
        <Reveal className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardHeading
                icon={CalendarClock}
                title="Upcoming renewals"
                description="Next 30 days, all currencies"
                action={
                  <Button asChild variant="ghost" size="sm" className="shrink-0">
                    <Link href="/app/calendar">
                      Calendar <ArrowRight className="ml-1 size-3.5" />
                    </Link>
                  </Button>
                }
              />
            </CardHeader>
            <CardContent>
              {renewalItems.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Nothing due in the next 30 days.
                </p>
              ) : (
                <RenewalsList items={renewalItems} />
              )}
            </CardContent>
          </Card>
        </Reveal>

        <div className="space-y-4">
          {data.trialsEnding.length > 0 && (
            <Card className="border-warning-border bg-warning-soft/50">
              <CardHeader className="pb-3">
                <CardHeading icon={CircleAlert} tone="warning" title="Trials ending soon" />
              </CardHeader>
              <CardContent className="space-y-2">
                {data.trialsEnding.map(({ id, name, daysLeft }) => (
                  <Link
                    key={id}
                    href={`/app/subscriptions/${id}`}
                    className="flex items-center justify-between rounded-lg bg-card px-3 py-2 text-sm shadow-xs transition-colors hover:bg-muted/60"
                  >
                    <span className="truncate font-medium">{name}</span>
                    <Badge
                      variant="outline"
                      className="border-warning-border bg-warning-soft text-warning"
                    >
                      {daysLeft === 0 ? "ends today" : `${daysLeft}d left`}
                    </Badge>
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-3">
              <CardHeading icon={TrendingUp} title="Most expensive" />
            </CardHeader>
            <CardContent className="space-y-2.5">
              {data.mostExpensive.map((sub) => (
                <Link
                  key={sub.id}
                  href={`/app/subscriptions/${sub.id}`}
                  className="flex items-center gap-2.5 text-sm"
                >
                  <ProviderChip name={sub.provider ?? sub.name} size="sm" />
                  <span className="flex-1 truncate">{sub.name}</span>
                  <span className="font-medium tabular-nums">
                    {formatMoney(sub.monthlyMinor, cur)}/mo
                  </span>
                </Link>
              ))}
              {data.mostExpensive.length === 0 && (
                <p className="text-sm text-muted-foreground">Nothing here yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Reveal>
        <Card>
          <CardHeader>
            <CardHeading icon={Clock} title="Recent activity" />
          </CardHeader>
          <CardContent>
            {data.recentActivity.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No activity yet — changes you make will show up here.
              </p>
            ) : (
              <ul className="divide-y">
                {data.recentActivity.map((entry) => {
                  return (
                    <li key={entry.id} className="flex items-center justify-between py-2 text-sm">
                      <span>
                        {entry.label}
                        {entry.name ? (
                          <span className="text-muted-foreground"> — {entry.name}</span>
                        ) : null}
                        {entry.viaAgent ? (
                          <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                            {entry.viaAgent}
                          </span>
                        ) : null}
                      </span>
                      <span className="text-xs text-muted-foreground">{entry.dateLabel}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </Reveal>
    </div>
  );
}
