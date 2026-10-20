"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ChartPie, Home, PiggyBank, ReceiptText } from "@/components/icons";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/app", label: "Overview", icon: Home, exact: true },
  { href: "/app/subscriptions", label: "Subscriptions", icon: ReceiptText, exact: false },
  { href: "/app/calendar", label: "Calendar", icon: CalendarDays, exact: false },
  { href: "/app/analytics", label: "Analytics", icon: ChartPie, exact: false },
  { href: "/app/savings", label: "Savings", icon: PiggyBank, exact: false },
];

/** Bottom navigation for phones — the five primary destinations. */
export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Primary (mobile)"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <div className="grid grid-cols-5">
        {ITEMS.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 py-1.5 text-[10px] font-medium transition-colors",
                active ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-[22px]" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
