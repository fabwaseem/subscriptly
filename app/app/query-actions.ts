"use server";

import { format } from "date-fns";
import type { NextRenewal } from "@/components/dashboard/countdown-card";
import type { RenewalItem } from "@/components/dashboard/renewals-list";
import type { SubItem } from "@/components/subscriptions-explorer";
import { describeInterval, nextBillingFor } from "@/lib/billing-adapter";
import { requireUser } from "@/lib/session";
import { getAnalyticsData, type AnalyticsPageData } from "@/lib/services/analytics";
import { getDashboardData } from "@/lib/services/dashboard";
import { getOneTimePaymentSummary } from "@/lib/services/one-time-payments";
import { listCategories } from "@/lib/services/categories";
import { listPaymentMethods } from "@/lib/services/payment-methods";
import { getPreferences } from "@/lib/services/preferences";
import { getSubscription, listSubscriptions } from "@/lib/services/subscriptions";
import { subscriptionToFormDefaults } from "./subscriptions/form-data";
import type { SubscriptionInput } from "@/lib/validation";

/**
 * Client-side data access for the /app pages, consumed through TanStack
 * Query. These actions are the ONLY thing the client pages fetch: the
 * provider caches results (30s stale time), so revisiting a page shows
 * cached data instantly while a background refetch refreshes it, and the
 * sidebar prefetches on hover — that is what makes navigation feel fast
 * versus refetching everything server-side on every route change.
 *
 * Everything returned is render-ready plain data (dates pre-formatted as
 * strings), so no Date-shaped value has to survive the action boundary.
 * Business logic itself stays server-side and unchanged.
 */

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

const ACTION_LABELS: Record<string, string> = {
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
  "payment.created": "One-time payment added",
  "payment.updated": "One-time payment updated",
  "payment.deleted": "One-time payment deleted",
  "category.created": "Category created",
  "payment_method.created": "Payment method added",
  "import.completed": "Data imported",
};

function actionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action.replace(/[._]/g, " ");
}

export interface DashboardPageData {
  isEmpty: boolean;
  dateLine: string;
  greeting: string;
  firstName: string | null;
  hasPaymentMethod: boolean;
  paymentMethodLabel: string | null;
  cur: string;
  oneTime: { thisMonthMinor: number; thisMonthCount: number };
  monthlyTotalMinor: number;
  yearlyTotalMinor: number;
  previousMonthTotalMinor: number;
  dueNext7DaysMinor: number;
  activeCount: number;
  trialCount: number;
  totalCount: number;
  otherCurrencies: string[];
  fxAsOf: string | null;
  trend: { month: string; totalMinor: number }[];
  categoryBreakdown: { categoryId: string | null; name: string; color: string; monthlyMinor: number; share: number }[];
  mostExpensive: { id: string; name: string; provider: string | null; monthlyMinor: number }[];
  trialsEnding: { id: string; name: string; daysLeft: number }[];
  recentActivity: { id: string; label: string; name: string | null; viaAgent: string | null; dateLabel: string }[];
  nextRenewal: NextRenewal | null;
  nextCharge: { name: string; daysLabel: string; dateLabel: string } | null;
  renewalItems: RenewalItem[];
  dueIn7Count: number;
}

export async function getDashboardPageData(): Promise<DashboardPageData> {
  const user = await requireUser();
  const [data, prefs, oneTime] = await Promise.all([
    getDashboardData(user.id),
    getPreferences(user.id),
    getOneTimePaymentSummary(user.id),
  ]);
  const cur = data.currency;
  const firstName = user.name?.trim().split(/\s+/)[0] || null;
  const { hour, dateLine } = zonedNow(prefs.timezone);
  const greeting = greetingFor(hour);

  if (data.totalCount === 0) {
    const methods = await listPaymentMethods(user.id);
    const firstMethod = methods[0] ?? null;
    return {
      isEmpty: true,
      dateLine,
      greeting,
      firstName,
      hasPaymentMethod: methods.length > 0,
      paymentMethodLabel: firstMethod
        ? firstMethod.last4 && !firstMethod.name.includes(firstMethod.last4)
          ? `${firstMethod.name} ···· ${firstMethod.last4}`
          : firstMethod.name
        : null,
      cur,
      oneTime: { thisMonthMinor: 0, thisMonthCount: 0 },
      monthlyTotalMinor: 0,
      yearlyTotalMinor: 0,
      previousMonthTotalMinor: 0,
      dueNext7DaysMinor: 0,
      activeCount: 0,
      trialCount: 0,
      totalCount: 0,
      otherCurrencies: [],
      fxAsOf: null,
      trend: [],
      categoryBreakdown: [],
      mostExpensive: [],
      trialsEnding: [],
      recentActivity: [],
      nextRenewal: null,
      nextCharge: null,
      renewalItems: [],
      dueIn7Count: 0,
    };
  }

  // Next renewal + its full cycle length, both from the billing engine, so
  // the countdown ring's fraction is exact rather than decorative.
  const nextItem = data.upcoming[0] ?? null;
  let nextRenewal: NextRenewal | null = null;
  if (nextItem) {
    const following = nextBillingFor(nextItem.subscription, nextItem.date);
    const cycleDays = Math.max(1, Math.round((following.getTime() - nextItem.date.getTime()) / 86_400_000));
    nextRenewal = {
      subscriptionId: nextItem.subscription.id,
      name: nextItem.subscription.name,
      providerName: nextItem.subscription.provider ?? nextItem.subscription.name,
      amountMinor: nextItem.amountMinor,
      currency: nextItem.currency,
      dateLabel: format(nextItem.date, "EEE, MMM d"),
      intervalLabel: describeInterval(nextItem.subscription.intervalCount, nextItem.subscription.intervalUnit),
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

  return {
    isEmpty: false,
    dateLine,
    greeting,
    firstName,
    hasPaymentMethod: false,
    paymentMethodLabel: null,
    cur,
    oneTime: { thisMonthMinor: oneTime.thisMonthMinor, thisMonthCount: oneTime.thisMonthCount },
    monthlyTotalMinor: data.monthlyTotalMinor,
    yearlyTotalMinor: data.yearlyTotalMinor,
    previousMonthTotalMinor: data.previousMonthTotalMinor,
    dueNext7DaysMinor: data.dueNext7DaysMinor,
    activeCount: data.activeCount,
    trialCount: data.trialCount,
    totalCount: data.totalCount,
    otherCurrencies: data.otherCurrencies,
    fxAsOf: data.fxAsOf ? data.fxAsOf.toISOString() : null,
    trend: data.trend,
    categoryBreakdown: data.categoryBreakdown,
    mostExpensive: data.mostExpensive.map((sub) => ({
      id: sub.id,
      name: sub.name,
      provider: sub.provider,
      monthlyMinor: sub.monthlyMinor,
    })),
    trialsEnding: data.trialsEnding.map(({ subscription, daysLeft }) => ({
      id: subscription.id,
      name: subscription.name,
      daysLeft,
    })),
    recentActivity: data.recentActivity.map((entry) => {
      const meta = (entry.metaJson ?? {}) as { name?: string; source?: string; apiKeyName?: string };
      return {
        id: entry.id,
        label: actionLabel(entry.action),
        name: meta.name ?? null,
        viaAgent:
          meta.source === "mcp" || meta.source === "api"
            ? `via ${meta.source === "mcp" ? "MCP" : "API"}${meta.apiKeyName ? ` · ${meta.apiKeyName}` : ""}`
            : null,
        dateLabel: format(entry.createdAt, "MMM d, h:mm a"),
      };
    }),
    nextRenewal,
    nextCharge: nextItem
      ? {
          name: nextItem.subscription.name,
          daysLabel: daysPhrase(nextItem.daysUntil),
          dateLabel: format(nextItem.date, "MMM d"),
        }
      : null,
    renewalItems,
    dueIn7Count: data.upcoming.filter((u) => u.daysUntil <= 7).length,
  };
}

export interface SubscriptionsPageData {
  items: SubItem[];
  categories: { id: string; name: string }[];
  paymentMethods: { id: string; name: string }[];
  prefsCurrency: string;
}

export async function getSubscriptionsPageData(): Promise<SubscriptionsPageData> {
  const user = await requireUser();
  const [subs, categories, paymentMethods, prefs] = await Promise.all([
    listSubscriptions(user.id, { includeArchived: true }),
    listCategories(user.id),
    listPaymentMethods(user.id),
    getPreferences(user.id),
  ]);
  return {
    items: subs.map((sub) => ({
      id: sub.id,
      name: sub.name,
      provider: sub.provider,
      amountMinor: sub.amountMinor,
      currency: sub.currency,
      intervalCount: sub.intervalCount,
      intervalUnit: sub.intervalUnit,
      status: sub.status,
      tags: sub.tags,
      categoryId: sub.categoryId,
      categoryName: sub.category?.name ?? null,
      categoryColor: sub.category?.color ?? null,
      paymentName: sub.paymentMethod?.name ?? null,
      nextBillingISO: sub.nextBillingDate?.toISOString() ?? null,
      daysUntil: sub.daysUntilNextBilling,
      monthlyMinor: sub.monthlyMinor,
      yearlyMinor: sub.yearlyMinor,
      archived: sub.archivedAt !== null,
    })),
    categories: categories.map((c) => ({ id: c.id, name: c.name })),
    paymentMethods: paymentMethods.map((p) => ({ id: p.id, name: p.name })),
    prefsCurrency: prefs.currency,
  };
}

export async function getSubscriptionEditDefaults(id: string): Promise<SubscriptionInput | null> {
  const user = await requireUser();
  const sub = await getSubscription(user.id, id);
  return sub ? subscriptionToFormDefaults(sub) : null;
}

export async function getAnalyticsPageData(): Promise<AnalyticsPageData> {
  const user = await requireUser();
  return getAnalyticsData(user.id);
}
