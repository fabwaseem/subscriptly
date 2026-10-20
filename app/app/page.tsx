import Link from "next/link";
import { format } from "date-fns";
import {
  ArrowRight,
  CalendarClock,
  ChartLine,
  ChartPie,
  CircleAlert,
  ReceiptText,
  Sparkles,
  TrendingUp,
} from "@/components/icons";
import { CategoryDonut } from "@/components/charts/category-donut";
import { SpendingTrendChart } from "@/components/charts/spending-trend";
import { Aurora, DashboardHero } from "@/components/dashboard/hero";
import { GettingStarted } from "@/components/dashboard/getting-started";
import { CountdownCard, type NextRenewal } from "@/components/dashboard/countdown-card";
import { RenewalsList, type RenewalItem } from "@/components/dashboard/renewals-list";
import { StaggerGroup, StaggerItem } from "@/components/dashboard/reveal";
import { SavingsCard } from "@/components/dashboard/savings-card";
import { Reveal } from "@/components/marketing/reveal";
import { AnimatedCount, AnimatedMoney, Float } from "@/components/motion-primitives";
import { ProviderChip } from "@/components/provider-chip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { describeInterval, nextBillingFor } from "@/lib/billing-adapter";
import { formatMoney } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { getDashboardData } from "@/lib/services/dashboard";
import { listPaymentMethods } from "@/lib/services/payment-methods";
import { getPreferences } from "@/lib/services/preferences";

export const metadata = { title: "Overview" };

function actionLabel(action: string): string {
  const labels: Record<string, string> = {
    "subscription.created": "Subscription added",
    "subscription.updated": "Subscription updated",
    "subscription.deleted": "Subscription deleted",
    "subscription.duplicated": "Subscription duplicated",
    "subscription.archived": "Subscription archived",
    "subscription.restored": "Subscription restored",
    "subscription.status.cancelled": "Marked as cancelled",
    "subscription.status.active": "Reactivated",
    "subscription.status.paused": "Paused",
    "charge.recorded": "Charge recorded",
    "category.created": "Category created",
    "payment_method.created": "Payment method added",
    "import.completed": "Data imported",
  };
  return labels[action] ?? action.replace(/[._]/g, " ");
}

/** Current hour + editorial date line in the user's preferred timezone. */
function zonedNow(timeZone: string): { hour: number; dateLine: string } {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      hourCycle: "h23",
    }).formatToParts(new Date());
  } catch {
    parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      hourCycle: "h23",
    }).formatToParts(new Date());
  }
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const hour = Number(get("hour")) % 24;
  return { hour, dateLine: `${get("weekday")}, ${get("month")} ${get("day")}, ${get("year")}` };
}

function greetingFor(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function daysPhrase(daysUntil: number): string {
  if (daysUntil === 0) return "Today";
  if (daysUntil === 1) return "Tomorrow";
  return `in ${daysUntil} days`;
}

export default async function DashboardPage() {
  const user = await requireUser();
  const data = await getDashboardData(user.id);
  const prefs = await getPreferences(user.id);
  const cur = data.currency;

  const firstName = user.name?.trim().split(/\s+/)[0] || null;
  const { hour, dateLine } = zonedNow(prefs.timezone);
  const greeting = greetingFor(hour);

  if (data.totalCount === 0) {
    const methods = await listPaymentMethods(user.id);
    const firstMethod = methods[0] ?? null;
    const paymentMethodLabel = firstMethod
      ? firstMethod.last4 && !firstMethod.name.includes(firstMethod.last4)
        ? `${firstMethod.name} ···· ${firstMethod.last4}`
        : firstMethod.name
      : null;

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
                hasPaymentMethod={methods.length > 0}
                paymentMethodLabel={paymentMethodLabel}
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
              <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <tile.icon className="size-5" />
              </span>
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

  // Next renewal + its full cycle length, both from the billing engine, so
  // the countdown ring's fraction is exact rather than decorative.
  const nextItem = data.upcoming[0] ?? null;
  let nextRenewal: NextRenewal | null = null;
  if (nextItem) {
    const following = nextBillingFor(nextItem.subscription, nextItem.date);
    const cycleDays = Math.max(
      1,
      Math.round((following.getTime() - nextItem.date.getTime()) / 86_400_000),
    );
    nextRenewal = {
      subscriptionId: nextItem.subscription.id,
      name: nextItem.subscription.name,
      providerName: nextItem.subscription.provider ?? nextItem.subscription.name,
      amountMinor: nextItem.amountMinor,
      currency: nextItem.currency,
      dateLabel: format(nextItem.date, "EEE, MMM d"),
      intervalLabel: describeInterval(
        nextItem.subscription.intervalCount,
        nextItem.subscription.intervalUnit,
      ),
      daysLeft: nextItem.daysUntil,
      cycleDays,
    };
  }

  const renewalItems: RenewalItem[] = data.upcoming.slice(0, 5).map((item) => ({
    key: `${item.subscription.id}-${item.date.toISOString()}`,
    subscriptionId: item.subscription.id,
    name: item.subscription.name,
    providerName: item.subscription.provider ?? item.subscription.name,
    intervalLabel: describeInterval(item.subscription.intervalCount, item.subscription.intervalUnit),
    categoryName: item.subscription.category?.name ?? null,
    amountMinor: item.amountMinor,
    currency: item.currency,
    dateLabel: format(item.date, "EEE, MMM d"),
    daysUntil: item.daysUntil,
  }));

  const dueIn7Count = data.upcoming.filter((u) => u.daysUntil <= 7).length;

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
        nextCharge={
          nextItem
            ? {
                name: nextItem.subscription.name,
                daysLabel: daysPhrase(nextItem.daysUntil),
                dateLabel: format(nextItem.date, "MMM d"),
              }
            : null
        }
      />

      <StaggerGroup className="grid items-stretch gap-4 lg:grid-cols-3">
        <StaggerItem className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Spending trend</CardTitle>
              <CardDescription>Actual recorded charges per month (last 6 months)</CardDescription>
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
          <SavingsCard
            savingsMinor={data.savingsMonthlyMinor}
            monthlySpendMinor={data.monthlyTotalMinor}
            count={data.savingsCount}
            currency={cur}
          />
        </StaggerItem>

        <StaggerItem>
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Spend by category</CardTitle>
              <CardDescription>Normalized monthly cost</CardDescription>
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
            </CardContent>
          </Card>
        </StaggerItem>
      </StaggerGroup>

      <div className="grid gap-4 lg:grid-cols-3">
        <Reveal className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Upcoming renewals</CardTitle>
                <CardDescription>Next 30 days, all currencies</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/app/calendar">
                  Calendar <ArrowRight className="ml-1 size-3.5" />
                </Link>
              </Button>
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
                <CardTitle className="flex items-center gap-2 text-base">
                  <CircleAlert className="size-4 text-warning" /> Trials ending soon
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {data.trialsEnding.map(({ subscription, daysLeft }) => (
                  <Link
                    key={subscription.id}
                    href={`/app/subscriptions/${subscription.id}`}
                    className="flex items-center justify-between rounded-lg bg-card px-3 py-2 text-sm shadow-xs transition-colors hover:bg-muted/60"
                  >
                    <span className="truncate font-medium">{subscription.name}</span>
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
              <CardTitle className="text-base">Most expensive</CardTitle>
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
            <CardTitle>Recent activity</CardTitle>
          </CardHeader>
          <CardContent>
            {data.recentActivity.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No activity yet — changes you make will show up here.
              </p>
            ) : (
              <ul className="divide-y">
                {data.recentActivity.map((entry) => {
                  const meta = (entry.metaJson ?? {}) as { name?: string };
                  return (
                    <li key={entry.id} className="flex items-center justify-between py-2 text-sm">
                      <span>
                        {actionLabel(entry.action)}
                        {meta.name ? (
                          <span className="text-muted-foreground"> — {meta.name}</span>
                        ) : null}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {format(entry.createdAt, "MMM d, h:mm a")}
                      </span>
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
