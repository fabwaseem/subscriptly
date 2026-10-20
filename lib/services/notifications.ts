/**
 * Notification service — in-app notifications generated from subscription data.
 *
 * Generation is idempotent: every candidate carries a stable `dedupeKey`
 * (see `planNotifications`), and the Notification table has a unique
 * [userId, dedupeKey] constraint. Re-running generation never creates
 * duplicates; new notifications appear only when the underlying facts change.
 *
 * Pure logic lives in `planNotifications` so it can be unit-tested without a
 * database. The DB-backed helpers below use dynamic imports for the prisma
 * client so that importing this module never requires DATABASE_URL.
 */
import { formatMoney } from "../money";
import type { NotificationKind } from "../generated/prisma/enums";

// ---------------------------------------------------------------------------
// Pure planning
// ---------------------------------------------------------------------------

export interface PlanPreferences {
  renewalReminderDays: number;
  trialReminderDays: number;
}

export interface PriceHistoryPoint {
  id?: string;
  amountMinor: number;
  effectiveAt: Date;
}

/**
 * Minimal subscription shape needed by `planNotifications`. Compatible with
 * `SubscriptionView` (extra fields are ignored) and with lightweight test
 * fixtures.
 */
export interface PlanSubscription {
  id: string;
  name: string;
  status: "ACTIVE" | "TRIAL" | "PAUSED" | "CANCELLED" | "EXPIRED" | string;
  nextBillingDate?: Date | null;
  daysUntilNextBilling?: number | null;
  trialEndsAt?: Date | null;
  amountMinor: number;
  currency: string;
  priceHistory?: PriceHistoryPoint[];
}

export interface PlannedNotification {
  kind: NotificationKind;
  title: string;
  body: string;
  subscriptionId: string;
  dedupeKey: string;
}

const BILLABLE = new Set(["ACTIVE", "TRIAL", "PAUSED"]);

function utcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Whole UTC calendar days from `now` until `date`. */
function daysUntil(date: Date, now: Date): number {
  const a = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const b = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((a - b) / 86_400_000);
}

function renewalWindowOf(sub: PlanSubscription, now: Date): number | null {
  if (sub.nextBillingDate) {
    return sub.daysUntilNextBilling ?? daysUntil(sub.nextBillingDate, now);
  }
  return null;
}

export function planNotifications(
  subs: PlanSubscription[],
  prefs: PlanPreferences,
  now: Date = new Date(),
): PlannedNotification[] {
  const out: PlannedNotification[] = [];

  for (const sub of subs) {
    if (!BILLABLE.has(sub.status)) continue;

    // --- Renewal reminder: next charge inside the reminder window.
    const daysLeft = renewalWindowOf(sub, now);
    if (
      daysLeft !== null &&
      daysLeft >= 0 &&
      daysLeft <= prefs.renewalReminderDays &&
      sub.nextBillingDate
    ) {
      const chargeDay = utcDay(sub.nextBillingDate);
      out.push({
        kind: "RENEWAL_REMINDER",
        title: `${sub.name} renews in ${daysLeft === 0 ? "less than a day" : `${daysLeft} day${daysLeft === 1 ? "" : "s"}`}`,
        body:
          `Your subscription is billed ${formatMoney(sub.amountMinor, sub.currency)} ` +
          `on ${chargeDay}. Check the details before it charges.`,
        subscriptionId: sub.id,
        dedupeKey: `renewal:${sub.id}:${chargeDay}`,
      });
    }

    // --- Trial expiring: trial end inside the trial reminder window.
    if (sub.status === "TRIAL" && sub.trialEndsAt) {
      const trialDaysLeft = Math.ceil(
        (sub.trialEndsAt.getTime() - now.getTime()) / 86_400_000,
      );
      if (trialDaysLeft >= 0 && trialDaysLeft <= prefs.trialReminderDays) {
        const trialDay = utcDay(sub.trialEndsAt);
        out.push({
          kind: "TRIAL_EXPIRING",
          title: `${sub.name} trial ends ${trialDaysLeft === 0 ? "today" : `in ${trialDaysLeft} day${trialDaysLeft === 1 ? "" : "s"}`}`,
          body:
            `The trial converts to ${formatMoney(sub.amountMinor, sub.currency)} per billing period ` +
            `after ${trialDay}. Cancel before then if you don't want to keep it.`,
          subscriptionId: sub.id,
          dedupeKey: `trial:${sub.id}:${trialDay}`,
        });
      }
    }

    // --- Price increase: the latest recorded price is higher than the previous.
    const history = [...(sub.priceHistory ?? [])].sort(
      (a, b) => a.effectiveAt.getTime() - b.effectiveAt.getTime(),
    );
    if (history.length >= 2) {
      const previous = history[history.length - 2];
      const latest = history[history.length - 1];
      if (latest.amountMinor > previous.amountMinor) {
        const latestKey = latest.id ?? `${latest.effectiveAt.toISOString()}:${latest.amountMinor}`;
        const increase = latest.amountMinor - previous.amountMinor;
        const pct = Math.round((increase / previous.amountMinor) * 100);
        out.push({
          kind: "PRICE_INCREASE",
          title: `${sub.name} price increased ${pct}%`,
          body:
            `The recorded price rose from ${formatMoney(previous.amountMinor, sub.currency)} ` +
            `to ${formatMoney(latest.amountMinor, sub.currency)}. The increase alone costs ` +
            `${formatMoney(increase, sub.currency)} per billing period.`,
          subscriptionId: sub.id,
          dedupeKey: `price:${sub.id}:${latestKey}`,
        });
      }
    }
  }

  return out;
}

// ---------------------------------------------------------------------------
// DB-backed generation (idempotent) and reads
// ---------------------------------------------------------------------------

async function getDb() {
  const { prisma } = await import("@/lib/db");
  return prisma;
}

export interface GenerateResult {
  created: number;
  skipped: number;
}

/**
 * Generate notifications for one user from current data. Idempotent via the
 * unique [userId, dedupeKey] constraint — re-running creates no duplicates.
 * Returns how many rows were inserted vs. skipped (already existed).
 */
export async function generateNotificationsForUser(
  userId: string,
  now: Date = new Date(),
): Promise<GenerateResult> {
  const prisma = await getDb();
  const [{ getPreferences }, { listSubscriptions }] = await Promise.all([
    import("./preferences"),
    import("./subscriptions"),
  ]);

  const prefs = await getPreferences(userId);
  const subs = await listSubscriptions(userId, { includeArchived: false }, now);

  const historyRows = await prisma.priceHistory.findMany({
    where: { userId },
    orderBy: { effectiveAt: "asc" },
    select: { id: true, subscriptionId: true, amountMinor: true, effectiveAt: true },
  });
  const historyBySub = new Map<string, PriceHistoryPoint[]>();
  for (const point of historyRows) {
    const list = historyBySub.get(point.subscriptionId) ?? [];
    list.push({ id: point.id, amountMinor: point.amountMinor, effectiveAt: point.effectiveAt });
    historyBySub.set(point.subscriptionId, list);
  }

  const plans: PlanSubscription[] = subs.map((sub) => ({
    id: sub.id,
    name: sub.name,
    status: sub.status,
    nextBillingDate: sub.nextBillingDate,
    daysUntilNextBilling: sub.daysUntilNextBilling,
    trialEndsAt: sub.trialEndsAt,
    amountMinor: sub.amountMinor,
    currency: sub.currency,
    priceHistory: historyBySub.get(sub.id) ?? [],
  }));

  const candidates = planNotifications(plans, prefs, now);
  if (candidates.length === 0) return { created: 0, skipped: 0 };

  const result = await prisma.notification.createMany({
    data: candidates.map((c) => ({
      userId,
      kind: c.kind,
      title: c.title,
      body: c.body,
      subscriptionId: c.subscriptionId,
      dedupeKey: c.dedupeKey,
    })),
    skipDuplicates: true,
  });

  return { created: result.count, skipped: candidates.length - result.count };
}

/** Alias used by the notifications page — (re)generate on page load. */
export async function ensureNotifications(
  userId: string,
  now?: Date,
): Promise<GenerateResult> {
  return generateNotificationsForUser(userId, now);
}

/**
 * Generate notifications for every user. Used by the scheduled cron route.
 * Returns per-user counts plus totals.
 */
export async function generateNotificationsForAllUsers(
  now: Date = new Date(),
): Promise<{ users: number; created: number; skipped: number }> {
  const prisma = await getDb();
  const users = await prisma.user.findMany({ select: { id: true } });
  let created = 0;
  let skipped = 0;
  for (const user of users) {
    try {
      const result = await generateNotificationsForUser(user.id, now);
      created += result.created;
      skipped += result.skipped;
    } catch (error) {
      console.error("[notifications] generation failed for user", user.id, error);
    }
  }
  return { users: users.length, created, skipped };
}

export type NotificationRow = {
  id: string;
  kind: string;
  title: string;
  body: string;
  subscriptionId: string | null;
  dedupeKey: string | null;
  readAt: Date | null;
  createdAt: Date;
};

/** List notifications grouped with unread first, then newest first. */
export async function listNotifications(
  userId: string,
  limit = 100,
): Promise<NotificationRow[]> {
  const prisma = await getDb();
  const rows = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      kind: true,
      title: true,
      body: true,
      subscriptionId: true,
      dedupeKey: true,
      readAt: true,
      createdAt: true,
    },
  });
  return rows.sort((a, b) => {
    const aUnread = a.readAt === null ? 0 : 1;
    const bUnread = b.readAt === null ? 0 : 1;
    if (aUnread !== bUnread) return aUnread - bUnread;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });
}

export async function markNotificationRead(userId: string, id: string): Promise<void> {
  const prisma = await getDb();
  const result = await prisma.notification.updateMany({
    where: { id, userId },
    data: { readAt: new Date() },
  });
  if (result.count === 0) throw new Error("Notification not found");
}

export async function markAllNotificationsRead(userId: string): Promise<number> {
  const prisma = await getDb();
  const result = await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
  return result.count;
}

export async function deleteNotification(userId: string, id: string): Promise<void> {
  const prisma = await getDb();
  const result = await prisma.notification.deleteMany({ where: { id, userId } });
  if (result.count === 0) throw new Error("Notification not found");
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  const prisma = await getDb();
  return prisma.notification.count({ where: { userId, readAt: null } });
}
