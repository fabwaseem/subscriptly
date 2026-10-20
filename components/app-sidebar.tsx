"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Bell,
  CalendarDays,
  ChartPie,
  CreditCard,
  Download,
  Home,
  LogOut,
  PiggyBank,
  ReceiptText,
  Settings,
  Tags,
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
  SidebarRail,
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
import { signOut } from "@/lib/auth-client";

const NAV_MAIN = [
  { href: "/app", label: "Overview", icon: Home },
  { href: "/app/subscriptions", label: "Subscriptions", icon: ReceiptText },
  { href: "/app/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/app/analytics", label: "Analytics", icon: ChartPie },
  { href: "/app/savings", label: "Savings assistant", icon: PiggyBank },
];

const NAV_MANAGE = [
  { href: "/app/categories", label: "Categories", icon: Tags },
  { href: "/app/payment-methods", label: "Payment methods", icon: CreditCard },
  { href: "/app/notifications", label: "Notifications", icon: Bell },
  { href: "/app/import-export", label: "Import & export", icon: Download },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function AppSidebar({ user }: { user: { name: string; email: string } }) {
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
        <Link href="/app" className="flex items-center gap-2.5 px-1.5 py-1.5">
          <BrandMark className="size-8" />
          <span className="font-display text-[17px] font-semibold tracking-[-0.02em] group-data-[collapsible=icon]:hidden">
            Subscriptly
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Track</SidebarGroupLabel>
          <SidebarMenu>
            {NAV_MAIN.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={isActive(item.href)}
                  tooltip={item.label}
                  className="relative data-active:bg-transparent"
                >
                  <Link href={item.href}>
                    {isActive(item.href) && (
                      <motion.span
                        aria-hidden="true"
                        layoutId="sidebar-active-pill"
                        className="absolute inset-0 rounded-lg bg-sidebar-accent"
                        transition={{ type: "spring", stiffness: 500, damping: 40, mass: 0.8 }}
                      />
                    )}
                    <item.icon className="relative" />
                    <span className="relative">{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Manage</SidebarGroupLabel>
          <SidebarMenu>
            {NAV_MANAGE.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={isActive(item.href)}
                  tooltip={item.label}
                  className="relative data-active:bg-transparent"
                >
                  <Link href={item.href}>
                    {isActive(item.href) && (
                      <motion.span
                        aria-hidden="true"
                        layoutId="sidebar-active-pill"
                        className="absolute inset-0 rounded-lg bg-sidebar-accent"
                        transition={{ type: "spring", stiffness: 500, damping: 40, mass: 0.8 }}
                      />
                    )}
                    <item.icon className="relative" />
                    <span className="relative">{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg" className="w-full">
                  <Avatar className="size-9">
                    <AvatarFallback className="bg-accent text-accent-foreground text-xs font-semibold">
                      {initials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="flex min-w-0 flex-col items-start">
                    <span className="w-full truncate text-sm font-medium">{user.name}</span>
                    <span className="w-full truncate text-xs text-muted-foreground">{user.email}</span>
                  </span>
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-56">
                <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/app/settings">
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
      <SidebarRail />
    </Sidebar>
  );
}
