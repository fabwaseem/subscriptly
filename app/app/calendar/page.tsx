import Link from "next/link";
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight } from "@/components/icons";
import { CalendarAgenda, type MonthAgendaEntry } from "@/components/calendar/agenda";
import { MonthGrid } from "@/components/calendar/month-grid";
import { PageHeader } from "@/components/page-header";
import type { CalendarDayCell, CalendarEventItem } from "@/components/calendar/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { projectChargesFor } from "@/lib/billing-adapter";
import type { SubscriptionStatus } from "@/lib/generated/prisma/enums";
import { formatMoney } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { getPreferences } from "@/lib/services/preferences";
import { listSubscriptions, type SubscriptionView } from "@/lib/services/subscriptions";

export const metadata = { title: "Calendar" };

/**
 * Timezone approach: billing dates are UTC instants produced by the billing
 * engine. The calendar is a *display* grid of calendar dates in the user's
 * timezone (preferences.timezone), so:
 *  - the visible grid is built from plain calendar math on (year, month, day)
 *    — a calendar date's weekday/length is timezone-independent;
 *  - the projection window is [local midnight of the first grid cell, local
 *    midnight of the day after the last cell) converted to UTC instants, and
 *  - every projected instant / trial end is bucketed to its calendar date in
 *    the user's timezone via Intl.DateTimeFormat parts.
 * That keeps a charge anchored at e.g. 00:30 UTC on Nov 3 on Nov 3 for a UTC
 * user but on Nov 2 evening for a UTC-5 user — always the date they see.
 */

const BILLABLE: SubscriptionStatus[] = ["ACTIVE", "TRIAL", "PAUSED"];
const STATUS_FILTERS: { value: SubscriptionStatus | "ALL"; label: string }[] = [
  { value: "ALL", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "TRIAL", label: "Trial" },
  { value: "PAUSED", label: "Paused" },
];

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function dayKey(year: number, monthIdx: number, day: number) {
  return `${year}-${pad(monthIdx + 1)}-${pad(day)}`;
}

function monthParam(year: number, monthIdx: number) {
  return `${year}-${pad(monthIdx + 1)}`;
}

function parseMonthParam(raw: string | undefined, now: Date, timeZone: string) {
  if (raw && /^\d{4}-(0[1-9]|1[0-2])$/.test(raw)) {
    const [y, m] = raw.split("-").map(Number);
    return { year: y, monthIdx: m - 1 };
  }
  const parts = datePartsInTz(timeZone, now);
  return { year: parts.year, monthIdx: parts.month - 1 };
}

/** Calendar-date parts of an instant in `timeZone`. */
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

function dayKeyInTz(timeZone: string, instant: Date) {
  const p = datePartsInTz(timeZone, instant);
  return dayKey(p.year, p.month - 1, p.day);
}

/** UTC offset (ms) of `timeZone` at `instant`. */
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

/** The UTC instant of local midnight on a calendar date in `timeZone`. */
function zonedMidnightUtc(timeZone: string, year: number, monthIdx: number, day: number): Date {
  const guess = Date.UTC(year, monthIdx, day);
  let utc = guess - tzOffsetMs(timeZone, new Date(guess));
  // Recompute once: the offset at the guessed instant can differ across a DST edge.
  utc = guess - tzOffsetMs(timeZone, new Date(utc));
  return new Date(utc);
}

const WEEKDAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Pure calendar math: a day key's label doesn't depend on the timezone. */
function formatDayLabel(key: string, style: "long" | "short") {
  const [y, m, d] = key.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  if (style === "long") return `${WEEKDAY_LONG[weekday]}, ${MONTH_NAMES[m - 1]} ${d}, ${y}`;
  return `${WEEKDAY_SHORT[weekday]}, ${MONTH_NAMES[m - 1]} ${d}`;
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; day?: string; category?: string; status?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const prefs = await getPreferences(user.id);
  const timeZone = prefs.timezone;
  const now = new Date();

  const { year, monthIdx } = parseMonthParam(params.month, now, timeZone);
  const currentMonth = monthParam(year, monthIdx);
  const prev = new Date(Date.UTC(year, monthIdx - 1, 1));
  const next = new Date(Date.UTC(year, monthIdx + 1, 1));
  const prevParam = monthParam(prev.getUTCFullYear(), prev.getUTCMonth());
  const nextParam = monthParam(next.getUTCFullYear(), next.getUTCMonth());
  const todayParts = datePartsInTz(timeZone, now);
  const todayKey = dayKey(todayParts.year, todayParts.month - 1, todayParts.day);
  const todayParam = monthParam(todayParts.year, todayParts.month - 1);

  // ---- Filters (searchParams, server-rendered) -----------------------------
  const allSubs = await listSubscriptions(user.id, { includeArchived: false }, now);
  const billable = allSubs.filter((s) => BILLABLE.includes(s.status));

  const categories = new Map<string, string>();
  for (const sub of billable) {
    if (sub.categoryId && sub.category) categories.set(sub.categoryId, sub.category.name);
  }
  const categoryFilter =
    params.category && (params.category === "none" || categories.has(params.category))
      ? params.category
      : null;
  const statusFilter: SubscriptionStatus | "ALL" = STATUS_FILTERS.some((f) => f.value === params.status)
    ? (params.status as SubscriptionStatus | "ALL")
    : "ALL";

  const visible = billable.filter((sub) => {
    if (statusFilter !== "ALL" && sub.status !== statusFilter) return false;
    if (categoryFilter === "none" && sub.categoryId !== null) return false;
    if (categoryFilter && categoryFilter !== "none" && sub.categoryId !== categoryFilter) return false;
    return true;
  });

  const extraQuery =
    (categoryFilter ? `&category=${encodeURIComponent(categoryFilter)}` : "") +
    (statusFilter !== "ALL" ? `&status=${statusFilter}` : "");
  const hrefWith = (patch: Record<string, string | null>) => {
    const q = new URLSearchParams({ month: currentMonth });
    const cat = patch.category !== undefined ? patch.category : categoryFilter;
    const st = patch.status !== undefined ? patch.status : statusFilter !== "ALL" ? statusFilter : null;
    if (cat) q.set("category", cat);
    if (st) q.set("status", st);
    return `/app/calendar?${q.toString()}`;
  };

  // ---- Grid + projection window ---------------------------------------------
  const daysInMonth = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
  const firstWeekday = new Date(Date.UTC(year, monthIdx, 1)).getUTCDay();
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

  const cells: { key: string; dayOfMonth: number; inMonth: boolean }[] = [];
  for (let i = 0; i < cellCount; i++) {
    const date = new Date(Date.UTC(year, monthIdx, 1 - firstWeekday + i));
    const cy = date.getUTCFullYear();
    const cm = date.getUTCMonth();
    const cd = date.getUTCDate();
    cells.push({ key: dayKey(cy, cm, cd), dayOfMonth: cd, inMonth: cm === monthIdx && cy === year });
  }
  const firstCell = new Date(Date.UTC(year, monthIdx, 1 - firstWeekday));
  const lastCellExclusive = new Date(Date.UTC(year, monthIdx, 1 - firstWeekday + cellCount));
  const windowFrom = zonedMidnightUtc(
    timeZone,
    firstCell.getUTCFullYear(),
    firstCell.getUTCMonth(),
    firstCell.getUTCDate(),
  );
  const windowTo = zonedMidnightUtc(
    timeZone,
    lastCellExclusive.getUTCFullYear(),
    lastCellExclusive.getUTCMonth(),
    lastCellExclusive.getUTCDate(),
  );

  // projectChargesFor is inclusive on both ends; the window end is exclusive.
  const projectTo = new Date(windowTo.getTime() - 1);

  const eventsByDay = new Map<string, CalendarEventItem[]>();
  const push = (key: string, event: CalendarEventItem) => {
    const list = eventsByDay.get(key) ?? [];
    list.push(event);
    eventsByDay.set(key, list);
  };
  const toEvent = (sub: SubscriptionView, kind: CalendarEventItem["kind"], amountMinor: number) => ({
    kind,
    subscriptionId: sub.id,
    name: sub.name,
    provider: sub.provider,
    amountMinor,
    currency: sub.currency,
    categoryName: sub.category?.name ?? null,
    status: sub.status,
  });

  for (const sub of visible) {
    for (const charge of projectChargesFor(sub, windowFrom, projectTo)) {
      push(dayKeyInTz(timeZone, charge.date), toEvent(sub, "charge", charge.amountMinor));
    }
    if (
      sub.status === "TRIAL" &&
      sub.trialEndsAt &&
      sub.trialEndsAt >= windowFrom &&
      sub.trialEndsAt < windowTo
    ) {
      push(dayKeyInTz(timeZone, sub.trialEndsAt), toEvent(sub, "trial", sub.amountMinor));
    }
  }

  const gridDays: CalendarDayCell[] = cells.map((cell) => ({
    ...cell,
    isToday: cell.key === todayKey,
    events: (eventsByDay.get(cell.key) ?? []).sort((a, b) =>
      a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === "charge" ? -1 : 1,
    ),
  }));

  // ---- Selection + agenda ----------------------------------------------------
  const validDay =
    params.day && /^\d{4}-\d{2}-\d{2}$/.test(params.day) && cells.some((c) => c.key === params.day)
      ? params.day
      : todayParts.year === year && todayParts.month - 1 === monthIdx
        ? todayKey
        : dayKey(year, monthIdx, 1);
  const selectedEvents = eventsByDay.get(validDay) ?? [];

  const monthAgenda: MonthAgendaEntry[] = gridDays
    .filter((d) => d.inMonth && d.events.length > 0)
    .map((d) => ({
      dayKey: d.key,
      dayLabel: formatDayLabel(d.key, "short"),
      inMonth: true,
      events: d.events,
    }));

  // Month totals per currency (projected charges only — never mixed).
  const totalsByCurrency = new Map<string, number>();
  let monthChargeCount = 0;
  for (const entry of monthAgenda) {
    for (const event of entry.events) {
      if (event.kind !== "charge") continue;
      monthChargeCount += 1;
      totalsByCurrency.set(event.currency, (totalsByCurrency.get(event.currency) ?? 0) + event.amountMinor);
    }
  }

  const monthTitle = new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(year, monthIdx, 15, 12)));

  return (
    <div className="space-y-5">
      <PageHeader
        icon={CalendarDays}
        title="Calendar"
        description={`Projected charges and trial endings, shown in your timezone (${timeZone}).`}
        actions={
          <>
            <Button asChild variant="outline" size="icon" aria-label="Previous month">
              <Link href={`/app/calendar?month=${prevParam}${extraQuery}`} prefetch={false}>
                <ChevronLeft className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={`/app/calendar?month=${todayParam}${extraQuery}`} prefetch={false}>Today</Link>
            </Button>
            <Button asChild variant="outline" size="icon" aria-label="Next month">
              <Link href={`/app/calendar?month=${nextParam}${extraQuery}`} prefetch={false}>
                <ChevronRight className="size-4" />
              </Link>
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display text-xl font-semibold tracking-[-0.01em]">{monthTitle}</span>
        <span className="text-sm text-muted-foreground tabular-nums">
          · {monthChargeCount} projected charge{monthChargeCount === 1 ? "" : "s"}
          {totalsByCurrency.size > 0 &&
            ` · ${[...totalsByCurrency.entries()].map(([c, total]) => formatMoney(total, c)).join(" + ")}`}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5" aria-label="Filters">
        {STATUS_FILTERS.map((f) => (
          <Link
            key={f.value}
            href={hrefWith({ status: f.value === "ALL" ? null : f.value })}
            prefetch={false}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              statusFilter === f.value
                ? "border-primary bg-primary text-primary-foreground shadow-xs"
                : "border-border bg-card hover:border-primary/40 hover:bg-accent/60",
            )}
          >
            {f.label}
          </Link>
        ))}
        <span className="mx-1 hidden w-px bg-border sm:block" />
        <Link
          href={hrefWith({ category: null })}
          prefetch={false}
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
            categoryFilter === null
              ? "border-primary bg-primary text-primary-foreground shadow-xs"
              : "border-border bg-card hover:border-primary/40 hover:bg-accent/60",
          )}
        >
          All categories
        </Link>
        {[...categories.entries()].map(([id, name]) => (
          <Link
            key={id}
            href={hrefWith({ category: id })}
            prefetch={false}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              categoryFilter === id
                ? "border-primary bg-primary text-primary-foreground shadow-xs"
                : "border-border bg-card hover:border-primary/40 hover:bg-accent/60",
            )}
          >
            {name}
          </Link>
        ))}
        {billable.some((s) => s.categoryId === null) && (
          <Link
            href={hrefWith({ category: "none" })}
            prefetch={false}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              categoryFilter === "none"
                ? "border-primary bg-primary text-primary-foreground shadow-xs"
                : "border-border bg-card hover:border-primary/40 hover:bg-accent/60",
            )}
          >
            Uncategorized
          </Link>
        )}
      </div>

      {billable.length === 0 ? (
        <Card>
          <CardContent className="py-14 text-center">
            <span className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <CalendarPlus className="size-8" />
            </span>
            <p className="font-display text-lg font-semibold">No subscriptions to project yet</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Once you add a subscription, its projected charges and trial endings will appear here.
            </p>
            <Button asChild className="mt-5">
              <Link href="/app/subscriptions?new=1">Add a subscription</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-[1fr_360px]">
          <MonthGrid
            days={gridDays}
            monthParam={currentMonth}
            selectedDay={validDay}
            extraQuery={extraQuery}
          />
          <Card>
            <CardContent className="pt-1">
              <CalendarAgenda
                selectedLabel={formatDayLabel(validDay, "long")}
                selectedEvents={selectedEvents}
                monthAgenda={monthAgenda}
                selectedIsEmpty={selectedEvents.length === 0}
              />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
