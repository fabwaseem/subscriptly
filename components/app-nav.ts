import {
  ArrowUpDown,
  Bell,
  CalendarDays,
  ChartPie,
  CreditCard,
  Home,
  Layers,
  PiggyBank,
  Receipt,
  ReceiptText,
  Settings,
  type AppIcon,
} from "@/components/icons";

/** Shared navigation list for the command palette. */
export type AppNavItem = { href: string; label: string; icon: AppIcon; exact?: boolean };

export const APP_NAV_ITEMS: AppNavItem[] = [
  { href: "/app", label: "Overview", icon: Home, exact: true },
  { href: "/app/subscriptions", label: "Subscriptions", icon: ReceiptText },
  { href: "/app/payments", label: "One-time payments", icon: Receipt },
  { href: "/app/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/app/analytics", label: "Analytics", icon: ChartPie },
  { href: "/app/savings", label: "Savings assistant", icon: PiggyBank },
  { href: "/app/notifications", label: "Notifications", icon: Bell },
  { href: "/app/categories", label: "Categories", icon: Layers },
  { href: "/app/payment-methods", label: "Payment methods", icon: CreditCard },
  { href: "/app/import-export", label: "Import & export", icon: ArrowUpDown },
  { href: "/app/settings", label: "Settings", icon: Settings },
];
