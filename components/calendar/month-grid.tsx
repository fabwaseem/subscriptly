import Link from "next/link";
import { cn } from "@/lib/utils";
import type { CalendarDayCell } from "./types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_CHIPS = 3;

/**
 * Month grid for the billing calendar. Purely presentational: every cell is
 * a link that selects the day via `?day=` (month + active filters ride along
 * in `extraQuery`), so the whole grid is server-rendered.
 */
export function MonthGrid({
  days,
  monthParam,
  selectedDay,
  extraQuery,
}: {
  days: CalendarDayCell[];
  monthParam: string;
  selectedDay: string;
  /** Extra query string (leading "&" included) preserving active filters. */
  extraQuery: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl ring-1 ring-foreground/10">
      <div className="grid grid-cols-7 border-b bg-muted/40">
        {WEEKDAYS.map((d) => (
          <div
            key={d}
            className="px-2 py-1.5 text-center text-[11px] font-medium tracking-wide text-muted-foreground uppercase"
          >
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const selected = day.key === selectedDay;
          const charges = day.events.filter((e) => e.kind === "charge");
          const trials = day.events.filter((e) => e.kind === "trial");
          const shown = day.events.slice(0, MAX_CHIPS);
          return (
            <Link
              key={day.key}
              href={`/app/calendar?month=${monthParam}&day=${day.key}${extraQuery}`}
              aria-current={selected ? "date" : undefined}
              className={cn(
                "flex min-h-[92px] flex-col gap-1 border-r border-b p-1.5 transition-colors hover:bg-accent/60 sm:min-h-[104px]",
                "[&:nth-child(7n)]:border-r-0",
                !day.inMonth && "bg-muted/25",
                selected && "bg-primary/10 ring-2 ring-primary ring-inset hover:bg-primary/10",
              )}
            >
              <span className="flex items-center justify-between">
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full text-xs font-medium",
                    !day.inMonth && "text-muted-foreground",
                    day.isToday && "bg-primary font-bold text-primary-foreground",
                  )}
                >
                  {day.dayOfMonth}
                </span>
                {trials.length > 0 && (
                  <span
                    title="Trial ending"
                    className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400"
                  >
                    Trial
                  </span>
                )}
              </span>
              <span className="flex flex-col gap-0.5">
                {shown.map((event, i) => (
                  <span
                    key={`${event.subscriptionId}-${event.kind}-${i}`}
                    className={cn(
                      "flex items-center gap-1 truncate rounded px-1 py-0.5 text-[11px] leading-tight",
                      event.kind === "trial"
                        ? "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                        : "bg-primary/10 text-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "size-1.5 shrink-0 rounded-full",
                        event.kind === "trial" ? "bg-amber-500" : "bg-primary",
                      )}
                    />
                    <span className="truncate">{event.name}</span>
                  </span>
                ))}
                {day.events.length > MAX_CHIPS && (
                  <span className="px-1 text-[10px] text-muted-foreground">
                    +{day.events.length - MAX_CHIPS} more
                  </span>
                )}
                {charges.length > 0 && (
                  <span className="sr-only">
                    {charges.length} charge{charges.length === 1 ? "" : "s"} due
                  </span>
                )}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
