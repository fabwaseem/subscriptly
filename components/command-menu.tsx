"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { APP_NAV_ITEMS } from "@/components/app-nav";

/**
 * Global command palette (Cmd/Ctrl+K): quick navigation + create actions.
 * Also renders the search trigger that sits in the topbar (desktop) —
 * the sidebar's mobile search button opens the same dialog via context.
 */
export function CommandMenu() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    // Start the top loader: router.push produces no anchor click for the
    // loader's click listener to catch.
    window.dispatchEvent(new Event("top-loader:start"));
    router.push(href);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        aria-label="Search — opens command palette"
        className="hidden h-10 w-56 justify-start gap-2 rounded-xl bg-card px-3 font-normal text-muted-foreground shadow-xs hover:bg-muted hover:text-muted-foreground md:flex lg:w-72"
      >
        <Search className="size-4" />
        <span className="flex-1 text-left text-sm">Search or jump to…</span>
        <kbd className="pointer-events-none flex h-5 items-center gap-0.5 rounded-md border border-border bg-muted px-1.5 text-[10px] font-medium text-muted-foreground">
          ⌘K
        </kbd>
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen} title="Search" description="Jump to a page or create something new.">
        <Command className="rounded-2xl">
          <CommandInput placeholder="Search pages and actions…" />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup heading="Go to">
              {APP_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <CommandItem
                    key={item.href}
                    value={item.label}
                    onSelect={() => go(item.href)}
                    className="min-h-10"
                  >
                    <Icon className="size-[18px]" />
                    {item.label}
                  </CommandItem>
                );
              })}
            </CommandGroup>
            <CommandGroup heading="Actions">
              <CommandItem
                value="Add subscription"
                onSelect={() => go("/app/subscriptions?new=1")}
                className="min-h-10"
              >
                Add a subscription
              </CommandItem>
              <CommandItem
                value="Import CSV"
                onSelect={() => go("/app/import-export")}
                className="min-h-10"
              >
                Import subscriptions from CSV
              </CommandItem>
              <CommandItem
                value="Export data"
                onSelect={() => go("/app/import-export")}
                className="min-h-10"
              >
                Export my data
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
