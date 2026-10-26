"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  getAnalyticsPageData,
  getDashboardPageData,
  getSubscriptionsPageData,
} from "@/app/app/query-actions";
import { motion } from "motion/react";
import {
  ArrowUpDown,
  Bell,
  CalendarDays,
  ChartPie,
  CreditCard,
  Download,
  Home,
  LogOut,
  Receipt,
  ReceiptText,
  Settings,
  Tags,
  type AppIcon,
} from "@/components/icons";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { BrandMark } from "@/components/brand-mark";
import { providerColor } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { signOut } from "@/lib/auth-client";

const NAV_MAIN = [
  { href: "/app", label: "Overview", icon: Home },
  { href: "/app/subscriptions", label: "Subscriptions", icon: ReceiptText },
  { href: "/app/payments", label: "One-time payments", icon: Receipt },
  { href: "/app/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/app/analytics", label: "Analytics", icon: ChartPie },
];

const NAV_MANAGE = [
  { href: "/app/categories", label: "Categories", icon: Tags },
  { href: "/app/payment-methods", label: "Payment methods", icon: CreditCard },
  { href: "/app/notifications", label: "Notifications", icon: Bell },
  { href: "/app/import-export", label: "Import & export", icon: Download },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

type NavEntry = { href: string; label: string; icon: AppIcon };

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/**
 * One nav row. The active item keeps the gliding layout pill, gains a slim
 * green accent bar + soft glow, and its icon turns brand green. Items never
 * scale or shift on hover/press (user preference) — hover feedback is a
 * quiet background fade and a firmer label only.
 */
function NavItem({
  item,
  active,
  delay,
  badge,
}: {
  item: NavEntry;
  active: boolean;
  delay: number;
  badge?: number;
}) {
  const Icon = item.icon;
  const queryClient = useQueryClient();
  // Hover/focus prefetch: the three TanStack Query pages fetch in the
  // background before the click, so navigation lands on cached data.
  // (Fresh cache within the 30s stale window makes this a no-op.)
  const prefetchTargets: Record<string, { queryKey: string[]; queryFn: () => Promise<unknown> }> = {
    "/app": { queryKey: ["dashboard"], queryFn: getDashboardPageData },
    "/app/subscriptions": { queryKey: ["subscriptions"], queryFn: getSubscriptionsPageData },
    "/app/analytics": { queryKey: ["analytics"], queryFn: getAnalyticsPageData },
  };
  const prefetch = () => {
    if (active) return;
    const target = prefetchTargets[item.href];
    if (target) void queryClient.prefetchQuery(target);
  };
  return (
    <SidebarMenuItem className="sidebar-enter" style={{ animationDelay: `${delay}ms` }}>
      <SidebarMenuButton
        asChild
        isActive={active}
        tooltip={item.label}
        className={cn(
          "relative transition-colors duration-200 hover:bg-transparent active:bg-transparent data-active:bg-transparent motion-reduce:transition-none",
          badge ? "pr-9" : undefined,
        )}
      >
        <Link href={item.href} prefetch={false} onMouseEnter={prefetch} onFocus={prefetch}>
          {active && (
            <>
              <motion.span
                aria-hidden="true"
                layoutId="sidebar-active-pill"
                className="absolute inset-0 rounded-lg bg-sidebar-accent shadow-[0_1px_8px_-2px] shadow-primary/30"
                transition={{ type: "spring", stiffness: 500, damping: 40, mass: 0.8 }}
              />
              <motion.span
                aria-hidden="true"
                layoutId="sidebar-active-bar"
                className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-primary"
                transition={{ type: "spring", stiffness: 500, damping: 40, mass: 0.8 }}
              />
            </>
          )}
          {!active && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-lg bg-sidebar-accent/60 opacity-0 transition-opacity duration-300 ease-out group-hover/menu-button:opacity-100 motion-reduce:transition-none"
            />
          )}
          <span
            className={cn(
              "relative flex shrink-0 transition-colors duration-200 ease-out motion-reduce:transition-none",
              active && "text-primary",
            )}
          >
            <Icon />
            {badge ? (
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 hidden size-2 rounded-full bg-primary ring-2 ring-sidebar group-data-[collapsible=icon]:block"
              />
            ) : null}
          </span>
          <span className="relative group-hover/menu-button:font-medium">
            {item.label}
            {badge ? <span className="sr-only">, {badge} unread</span> : null}
          </span>
        </Link>
      </SidebarMenuButton>
      {badge ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-2 flex h-[18px] min-w-[18px] -translate-y-1/2 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground tabular-nums group-data-[collapsible=icon]:hidden"
        >
          <span className="tabular-nums">{badge > 9 ? "9+" : badge}</span>
        </span>
      ) : null}
    </SidebarMenuItem>
  );
}

export function AppSidebar({
  user,
  unreadCount = 0,
}: {
  user: { name: string; email: string };
  unreadCount?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const isActive = (href: string) =>
    href === "/app" ? pathname === "/app" : pathname === href || pathname.startsWith(`${href}/`);

  async function handleSignOut() {
    await signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link
          href="/app"
          prefetch={false}
          className="group/brand sidebar-enter flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 outline-none group-data-[collapsible=icon]:px-0 focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          style={{ animationDelay: "0ms" }}
        >
          <span className="relative shrink-0">
            <BrandMark className="size-8 transition-shadow duration-300 group-hover/brand:shadow-[0_0_0_1.5px_var(--sidebar-primary),0_6px_18px_-6px_var(--sidebar-primary)] motion-reduce:transition-none" />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
            >
              <span className="absolute inset-0 -translate-x-[130%] bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-500 ease-out group-hover/brand:translate-x-[130%] motion-reduce:hidden" />
            </span>
          </span>
          <span className="font-display text-[17px] font-semibold tracking-[-0.02em] group-data-[collapsible=icon]:hidden">
            Subscriptly<span className="text-primary">.</span>
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel
            className="sidebar-enter tracking-[0.14em]"
            style={{ animationDelay: "40ms" }}
          >
            Track
            <span aria-hidden="true" className="ml-1 h-px flex-1 bg-sidebar-border/80" />
          </SidebarGroupLabel>
          <SidebarMenu>
            {NAV_MAIN.map((item, i) => (
              <NavItem
                key={item.href}
                item={item}
                active={isActive(item.href)}
                delay={80 + i * 40}
              />
            ))}
          </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup>
          {/* Icon mode: the hidden group label is replaced by a slim centered divider. */}
          <div
            aria-hidden="true"
            className="mb-2 ml-1.5 hidden h-px w-6 bg-sidebar-border group-data-[collapsible=icon]:block"
          />
          <SidebarGroupLabel
            className="sidebar-enter tracking-[0.14em]"
            style={{ animationDelay: "300ms" }}
          >
            Manage
            <span aria-hidden="true" className="ml-1 h-px flex-1 bg-sidebar-border/80" />
          </SidebarGroupLabel>
          <SidebarMenu>
            {NAV_MANAGE.map((item, j) => (
              <NavItem
                key={item.href}
                item={item}
                active={isActive(item.href)}
                delay={340 + j * 40}
                badge={
                  item.href === "/app/notifications" && unreadCount > 0 ? unreadCount : undefined
                }
              />
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter
        className="sidebar-enter border-t border-sidebar-border/70 pt-3"
        style={{ animationDelay: "540ms" }}
      >
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="w-full rounded-xl border border-sidebar-border shadow-[0_1px_2px_rgba(22,21,15,0.05),0_10px_30px_-18px_rgba(22,21,15,0.35)] transition-colors duration-200 hover:bg-sidebar-accent/50 active:bg-sidebar-accent/50 data-open:bg-transparent data-open:hover:bg-sidebar-accent/50 group-data-[collapsible=icon]:border-transparent group-data-[collapsible=icon]:shadow-none motion-reduce:transition-none"
                >
                  <Avatar className="size-9">
                    <AvatarFallback
                      className="text-xs font-bold text-white"
                      style={{ backgroundColor: providerColor(user.name) }}
                    >
                      {initials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="flex min-w-0 flex-col items-start group-data-[collapsible=icon]:hidden">
                    <span className="w-full truncate text-sm font-medium">{user.name}</span>
                    <span className="w-full truncate text-xs text-muted-foreground">
                      {user.email}
                    </span>
                  </span>
                  {/* Plain switcher chevron: no filled box / badge behind it —
                      it sits directly on the row, muted and centered. All
                      hover/open feedback lives on the full row above
                      (soft tint, color-only). */}
                  <ArrowUpDown className="ml-auto size-4 shrink-0 self-center bg-transparent text-muted-foreground/80 group-data-[collapsible=icon]:hidden" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-60 rounded-xl shadow-lg">
                <DropdownMenuLabel className="flex flex-col gap-0.5">
                  <span className="truncate text-sm font-semibold text-foreground">{user.name}</span>
                  <span className="truncate text-xs font-normal text-muted-foreground">
                    {user.email}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/app/settings" prefetch={false}>
                    <Settings className="mr-2 size-4" /> Account settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="mr-2 size-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
