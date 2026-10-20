import Link from "next/link";
import { CalendarDays } from "@/components/icons";
import { ProviderChip } from "@/components/provider-chip";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/money";
import type { CalendarEventItem } from "./types";

export interface MonthAgendaEntry {
  /** Day key "YYYY-MM-DD" (user's timezone). */
  dayKey: string;
  dayLabel: string;
  inMonth: boolean;
  events: CalendarEventItem[];
}

function EventRow({ event }: { event: CalendarEventItem }) {
  return (
    <Link
      href={`/app/subscriptions/${event.subscriptionId}`}
      className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-accent/70"
    >
      <ProviderChip name={event.provider ?? event.name} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{event.name}</span>
        <span className="block text-xs text-muted-foreground">
          {event.categoryName ?? "Uncategorized"}
          {event.kind === "trial" ? " · trial" : ""}
        </span>
      </span>
      {event.kind === "trial" ? (
        <Badge variant="outline" className="border-warning-border bg-warning-soft text-warning">
          Trial ends
        </Badge>
      ) : (
        <span className="text-sm font-semibold">{formatMoney(event.amountMinor, event.currency)}</span>
      )}
    </Link>
  );
}

/**
 * Agenda panel: selected-day detail followed by a month overview grouped by
 * day. All data is precomputed server-side (amounts formatted at render).
 */
export function CalendarAgenda({
  selectedLabel,
  selectedEvents,
  monthAgenda,
  selectedIsEmpty,
}: {
  selectedLabel: string;
  selectedEvents: CalendarEventItem[];
  monthAgenda: MonthAgendaEntry[];
  selectedIsEmpty: boolean;
}) {
  return (
    <div className="space-y-6">
      <section aria-label="Selected day">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[11px] font-semibold tracking-[0.14em] whitespace-nowrap text-muted-foreground uppercase">
            {selectedLabel}
          </h2>
          <span className="text-xs whitespace-nowrap text-muted-foreground">
            {selectedEvents.length === 0
              ? "nothing scheduled"
              : `${selectedEvents.length} event${selectedEvents.length === 1 ? "" : "s"}`}
          </span>
          <span aria-hidden="true" className="h-px flex-1 bg-border" />
        </div>
        <div className="mt-2 divide-y divide-border/60">
          {selectedIsEmpty ? (
            <p className="py-4 text-sm text-muted-foreground">
              No charges or trial endings on this day.
            </p>
          ) : (
            selectedEvents.map((event, i) => (
              <EventRow key={`${event.subscriptionId}-${event.kind}-${i}`} event={event} />
            ))
          )}
        </div>
      </section>

      <section aria-label="Month overview">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[11px] font-semibold tracking-[0.14em] whitespace-nowrap text-muted-foreground uppercase">
            This month
          </h2>
          <span aria-hidden="true" className="h-px flex-1 bg-border" />
        </div>
        {monthAgenda.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">No scheduled charges this month.</p>
        ) : (
          <ul className="mt-2 space-y-4">
            {monthAgenda.map((entry) => (
              <li key={entry.dayKey}>
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <CalendarDays className="size-3.5 text-primary" />
                  {entry.dayLabel}
                </p>
                <div className="mt-1 divide-y divide-border/60">
                  {entry.events.map((event, i) => (
                    <EventRow key={`${event.subscriptionId}-${event.kind}-${i}`} event={event} />
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
