import Link from "next/link";
import { format } from "date-fns";
import {
  ArrowRight,
  CalendarClock,
  CircleAlert,
  PiggyBank,
  Plus,
  ReceiptText,
  Sparkles,
  TrendingUp,
  Wallet,
} from "@/components/icons";
import { CategoryDonut } from "@/components/charts/category-donut";
import { SpendingTrendChart } from "@/components/charts/spending-trend";
import { AnimatedCount, AnimatedMoney, Float } from "@/components/motion-primitives";
import { PageHeader } from "@/components/page-header";
import { ProviderChip } from "@/components/provider-chip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { describeInterval } from "@/lib/billing-adapter";
import { formatMoney } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { getDashboardData } from "@/lib/services/dashboard";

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

export default async function DashboardPage() {
  const user = await requireUser();
  const data = await getDashboardData(user.id);
  const cur = data.currency;

  if (data.totalCount === 0) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <Float className="mx-auto mb-5 w-fit" amplitude={4} duration={5}>
          <span className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Sparkles className="size-8" />
          </span>
        </Float>
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.02em] sm:text-3xl">
          Welcome to Subscriptly, {user.name.split(" ")[0]}
        </h1>
        <p className="mt-2 leading-relaxed text-muted-foreground">
          Add your first subscription and Subscriptly will track its renewals, normalize its cost,
          and warn you before every charge.
        </p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/app/subscriptions/new">
            <Plus className="mr-1 size-4" /> Add your first subscription
          </Link>
        </Button>
        <p className="mt-4 text-xs text-muted-foreground">
          Tip: default categories are already set up. You can rename them under Categories.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description={`Your recurring spending at a glance, in ${cur}.${
          data.otherCurrencies.length > 0
            ? ` Subscriptions in ${data.otherCurrencies.join(", ")} are tracked separately and not mixed into these totals.`
            : ""
        }`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="transition-all duration-200 hover:-translate-y-0.5 hover:shadow-raised">
          <CardHeader className="flex flex-row items-start justify-between pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Monthly spend</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Wallet className="size-5" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="font-display text-[32px] leading-none font-semibold tracking-[-0.02em] tabular-nums">
              <AnimatedMoney minor={data.monthlyTotalMinor} currency={cur} />
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Recorded charges last month: {formatMoney(data.previousMonthTotalMinor, cur)}
            </p>
          </CardContent>
        </Card>
        <Card className="transition-all duration-200 hover:-translate-y-0.5 hover:shadow-raised">
          <CardHeader className="flex flex-row items-start justify-between pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Yearly estimate</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <TrendingUp className="size-5" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="font-display text-[32px] leading-none font-semibold tracking-[-0.02em] tabular-nums">
              <AnimatedMoney minor={data.yearlyTotalMinor} currency={cur} />
            </p>
            <p className="mt-2 text-xs text-muted-foreground">Normalized across all billing intervals</p>
          </CardContent>
        </Card>
        <Card className="transition-all duration-200 hover:-translate-y-0.5 hover:shadow-raised">
          <CardHeader className="flex flex-row items-start justify-between pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active subscriptions</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ReceiptText className="size-5" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="font-display text-[32px] leading-none font-semibold tracking-[-0.02em] tabular-nums">
              <AnimatedCount value={data.activeCount} />
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {data.trialCount > 0 ? `${data.trialCount} on free trial` : `${data.totalCount} tracked in total`}
            </p>
          </CardContent>
        </Card>
        <Card className="transition-all duration-200 hover:-translate-y-0.5 hover:shadow-raised">
          <CardHeader className="flex flex-row items-start justify-between pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Due in next 7 days</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <CalendarClock className="size-5" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="font-display text-[32px] leading-none font-semibold tracking-[-0.02em] tabular-nums">
              <AnimatedMoney minor={data.dueNext7DaysMinor} currency={cur} />
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {data.upcoming.filter((u) => u.daysUntil <= 7).length} payment(s) coming up
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Spending trend</CardTitle>
            <CardDescription>Actual recorded charges per month (last 6 months)</CardDescription>
          </CardHeader>
          <CardContent>
            <SpendingTrendChart data={data.trend} currency={cur} />
          </CardContent>
        </Card>
        <Card>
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
                      <span className="size-2.5 rounded-sm" style={{ backgroundColor: entry.color }} />
                      <span className="flex-1 truncate">{entry.name}</span>
                      <span className="font-medium">{formatMoney(entry.monthlyMinor, cur)}</span>
                      <span className="w-10 text-right text-xs text-muted-foreground">
                        {Math.round(entry.share * 100)}%
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="py-10 text-center text-sm text-muted-foreground">No categorized spending yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Upcoming payments</CardTitle>
              <CardDescription>Next 30 days, all currencies</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/app/calendar">
                Calendar <ArrowRight className="ml-1 size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {data.upcoming.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Nothing due in the next 30 days.</p>
            ) : (
              <ul className="divide-y">
                {data.upcoming.map((item) => (
                  <li key={`${item.subscription.id}-${item.date.toISOString()}`}>
                    <Link
                      href={`/app/subscriptions/${item.subscription.id}`}
                      className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-accent"
                    >
                      <ProviderChip name={item.subscription.provider ?? item.subscription.name} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{item.subscription.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {describeInterval(item.subscription.intervalCount, item.subscription.intervalUnit)}
                          {item.subscription.category ? ` · ${item.subscription.category.name}` : ""}
                        </span>
                      </span>
                      <span className="text-right">
                        <span className="block text-sm font-semibold tabular-nums">
                          {formatMoney(item.amountMinor, item.currency)}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {item.daysUntil === 0 ? "Today" : item.daysUntil === 1 ? "Tomorrow" : `in ${item.daysUntil} days`}
                          {" · "}
                          {format(item.date, "MMM d")}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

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
                    <Badge variant="outline" className="border-warning-border bg-warning-soft text-warning">
                      {daysLeft === 0 ? "ends today" : `${daysLeft}d left`}
                    </Badge>
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}

          <Card className="border-primary/25 bg-primary/[0.05]">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <PiggyBank className="size-4 text-primary" /> Potential savings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-display text-[28px] leading-none font-semibold tracking-[-0.02em] tabular-nums">
                <AnimatedMoney minor={data.savingsMonthlyMinor} currency={cur} />
                <span className="text-sm font-normal text-muted-foreground"> /mo</span>
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Across {data.savingsCount} opportunities found by the rules-based assistant.
              </p>
              <Button asChild variant="default" size="sm" className="mt-4">
                <Link href="/app/savings">
                  Review savings <ArrowRight className="ml-1 size-3.5" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Most expensive</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {data.mostExpensive.map((sub) => (
                <Link key={sub.id} href={`/app/subscriptions/${sub.id}`} className="flex items-center gap-2.5 text-sm">
                  <ProviderChip name={sub.provider ?? sub.name} size="sm" />
                  <span className="flex-1 truncate">{sub.name}</span>
                  <span className="font-medium tabular-nums">{formatMoney(sub.monthlyMinor, cur)}/mo</span>
                </Link>
              ))}
              {data.mostExpensive.length === 0 && (
                <p className="text-sm text-muted-foreground">Nothing here yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent activity</CardTitle>
        </CardHeader>
        <CardContent>
          {data.recentActivity.length === 0 ? (
            <p className="text-sm text-muted-foreground">No activity yet — changes you make will show up here.</p>
          ) : (
            <ul className="divide-y">
              {data.recentActivity.map((entry) => {
                const meta = (entry.metaJson ?? {}) as { name?: string };
                return (
                  <li key={entry.id} className="flex items-center justify-between py-2 text-sm">
                    <span>
                      {actionLabel(entry.action)}
                      {meta.name ? <span className="text-muted-foreground"> — {meta.name}</span> : null}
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
    </div>
  );
}
