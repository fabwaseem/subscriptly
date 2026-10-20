/**
 * Serializable shapes shared between the calendar page (server) and its
 * presentational components. Dates travel as pre-formatted day keys
 * ("YYYY-MM-DD" in the user's timezone) and labels, never as Date objects.
 */

export interface CalendarEventItem {
  kind: "charge" | "trial";
  subscriptionId: string;
  name: string;
  provider: string | null;
  amountMinor: number;
  currency: string;
  categoryName: string | null;
  status: string;
}

export interface CalendarDayCell {
  /** Calendar date in the user's timezone, "YYYY-MM-DD". */
  key: string;
  dayOfMonth: number;
  inMonth: boolean;
  isToday: boolean;
  events: CalendarEventItem[];
}
