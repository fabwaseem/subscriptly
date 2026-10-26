import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Bell, Plus } from "@/components/icons";
import { AppSidebar } from "@/components/app-sidebar";
import { BrandMark } from "@/components/brand-mark";
import { CommandMenu } from "@/components/command-menu";
import { MobileNav } from "@/components/mobile-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ensureDefaultCategories } from "@/lib/services/categories";
import { getPreferences } from "@/lib/services/preferences";

/** The signed-in app is private product surface — never indexed. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  // These three are independent — run them concurrently instead of paying
  // a full database roundtrip each before the page can start rendering.
  const [, , unreadCount] = await Promise.all([
    ensureDefaultCategories(user.id),
    getPreferences(user.id), // ensures a preferences row exists
    prisma.notification.count({
      where: { userId: user.id, readAt: null },
    }),
  ]);

  return (
    <SidebarProvider>
      <AppSidebar user={{ name: user.name, email: user.email }} unreadCount={unreadCount} />
      <SidebarInset>
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-border bg-background/80 px-4 shadow-[0_1px_16px_-8px_rgb(22_21_15/0.18)] backdrop-blur-md md:px-6">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-1 h-5" />
          <Link href="/app" className="flex items-center gap-2 md:hidden" aria-label="Subscriptly home">
            <BrandMark className="size-8" />
            <span className="font-display text-[17px] font-semibold tracking-[-0.02em]">Subscriptly</span>
          </Link>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <CommandMenu />
            <Button asChild size="sm" className="hidden h-9 sm:inline-flex">
              <Link href="/app/subscriptions?new=1">
                <Plus className="mr-1 size-4" /> Add subscription
              </Link>
            </Button>
            <Button asChild size="icon-sm" className="sm:hidden" aria-label="Add subscription">
              <Link href="/app/subscriptions?new=1">
                <Plus className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="icon" className="relative" aria-label="Notifications">
              <Link href="/app/notifications">
                <Bell className="size-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground ring-2 ring-background">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Link>
            </Button>
            <ThemeToggle />
          </div>
        </header>
        {/*
          THE app-wide content width lives here and only here: every page in
          /app renders inside this container (max-w-[1440px], same padding
          rhythm as the overview). Pages must not add their own max-w caps —
          that's what made widths drift apart before the 2026-10-20 unify.
        */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-6 pb-24 md:px-6 md:pt-8 md:pb-10 lg:px-10">
          {children}
        </main>
        <MobileNav />
      </SidebarInset>
    </SidebarProvider>
  );
}
