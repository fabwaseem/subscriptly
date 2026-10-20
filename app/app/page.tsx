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
        <span className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Sparkles className="size-7" />
        </span>
        <h1 className="text-2xl font-bold tracking-tight">Welcome to Subscriptly, {user.name.split(" ")[0]}</h1>
        <p className="mt-2 text-muted-foreground">
          Add your first subscription and Subscriptly will track its renewals, normalize its cost,
          and warn you before every charge.
        </p>
        <Button asChild className="mt-6">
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
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
        <p className="text-sm text-muted-foreground">
          Your recurring spending at a glance, in {cur}.
          {data.otherCurrencies.length > 0 &&
            ` Subscriptions in ${data.otherCurrencies.join(", ")} are tracked separately and not mixed into these totals.`}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Monthly spend</CardTitle>
            <Wallet className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tracking-tight">{formatMoney(data.monthlyTotalMinor, cur)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Recorded charges last month: {formatMoney(data.previousMonthTotalMinor, cur)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Yearly estimate</CardTitle>
            <TrendingUp className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tracking-tight">{formatMoney(data.yearlyTotalMinor, cur)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Normalized across all billing intervals</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active subscriptions</CardTitle>
            <ReceiptText className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tracking-tight">{data.activeCount}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {data.trialCount > 0 ? `${data.trialCount} on free trial` : `${data.totalCount} tracked in total`}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Due in next 7 days</CardTitle>
            <CalendarClock className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tracking-tight">{formatMoney(data.dueNext7DaysMinor, cur)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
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
                        <span className="block text-sm font-semibold">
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
            <Card className="border-amber-500/40">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <CircleAlert className="size-4 text-amber-500" /> Trials ending soon
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {data.trialsEnding.map(({ subscription, daysLeft }) => (
                  <Link
                    key={subscription.id}
                    href={`/app/subscriptions/${subscription.id}`}
                    className="flex items-center justify-between rounded-lg bg-amber-500/10 px-3 py-2 text-sm transition-colors hover:bg-amber-500/15"
                  >
                    <span className="truncate font-medium">{subscription.name}</span>
                    <Badge variant="outline" className="border-amber-500/50 text-amber-600 dark:text-amber-400">
                      {daysLeft === 0 ? "ends today" : `${daysLeft}d left`}
                    </Badge>
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <PiggyBank className="size-4 text-primary" /> Potential savings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tracking-tight">
                {formatMoney(data.savingsMonthlyMinor, cur)}
                <span className="text-sm font-normal text-muted-foreground"> /mo</span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Across {data.savingsCount} opportunities found by the rules-based assistant.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-3">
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
                  <span className="font-medium">{formatMoney(sub.monthlyMinor, cur)}/mo</span>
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
