"use client";

import { motion } from "motion/react";
import { ProviderChip } from "@/components/provider-chip";
import { Bell, PiggyBank, TrendingDown, TriangleAlert } from "@/components/icons";
import { AnimatedNumber, EASE_OUT, Float } from "@/components/motion-primitives";
import { cn } from "@/lib/utils";

const ROWS = [
  { name: "Figma", category: "Design", amount: "$15.00", cycle: "Monthly", next: "Oct 28" },
  { name: "Spotify", category: "Music", amount: "$11.99", cycle: "Monthly", next: "Nov 02" },
  { name: "Notion", category: "Productivity", amount: "$10.00", cycle: "Monthly", next: "Nov 05" },
  { name: "iCloud+", category: "Storage", amount: "$2.99", cycle: "Monthly", next: "Nov 09" },
];

const STATS: {
  label: string;
  value: number;
  format: (v: number) => string;
  suffix?: string;
  note: string;
  good: boolean;
  accent?: boolean;
}[] = [
  {
    label: "Monthly spend",
    value: 187.42,
    format: (v) => `$${v.toFixed(2)}`,
    note: "8.2% less than Sept",
    good: true,
  },
  {
    label: "Yearly forecast",
    value: 2248,
    format: (v) => `$${Math.round(v).toLocaleString("en-US")}`,
    note: "Across 14 services",
    good: false,
  },
  {
    label: "Potential saving",
    value: 312,
    format: (v) => `$${Math.round(v).toLocaleString("en-US")}`,
    suffix: "/yr",
    note: "2 suggestions found",
    good: true,
    accent: true,
  },
];

const BARS = [42, 58, 51, 66, 61, 78];
const MONTHS = ["May", "Jun", "Jul", "Aug", "Sep", "Oct"];

/**
 * Hand-built product preview: a miniature dashboard rendered in JSX (no
 * image), layered with a savings card and a trial alert, like the real app.
 */
export function DashboardMock() {
  return (
    <div className="relative w-full pb-10 sm:pb-12" aria-hidden="true">
      <div className="relative rounded-2xl border border-border bg-card shadow-raised">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <p className="font-display text-[15px] font-semibold tracking-[-0.01em]">October overview</p>
            <p className="mt-0.5 text-xs text-muted-foreground">5 active subscriptions · 1 trial ending</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-secondary-foreground">
            <Bell className="size-3.5 text-primary" /> 2 reminders on
          </span>
        </div>

        <div className="space-y-5 px-5 py-5">
          <div className="grid grid-cols-3 gap-3">
            {STATS.map((stat) => (
              <div
                key={stat.label}
                className={cn(
                  "rounded-xl border p-3",
                  stat.accent ? "border-primary/25 bg-primary/[0.06]" : "border-border bg-background",
                )}
              >
                <p className="text-[10px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                  {stat.label}
                </p>
                <p
                  className={cn(
                    "mt-1.5 font-display text-lg font-semibold tracking-[-0.01em] tabular-nums sm:text-xl",
                    stat.accent && "text-primary",
                  )}
                >
                  <AnimatedNumber value={stat.value} format={stat.format} />
                  {stat.suffix}
                </p>
                <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                  {stat.good && stat.label === "Monthly spend" && (
                    <TrendingDown className="size-3 text-primary" />
                  )}
                  {stat.note}
                </p>
              </div>
            ))}
          </div>

          {/* Mini bar chart — pure CSS heights, grown in with Motion */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium">Spend by month</span>
              <span className="text-muted-foreground">Last 6 months</span>
            </div>
            <div className="flex h-20 items-end gap-2">
              {BARS.map((h, i) => (
                <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <motion.div
                    className={`w-full origin-bottom rounded-t-md ${i === 5 ? "bg-primary" : "bg-primary/25"}`}
                    style={{ height: `${h}%` }}
                    initial={{ scaleY: 0 }}
                    whileInView={{ scaleY: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.55, delay: 0.35 + i * 0.06, ease: EASE_OUT }}
                  />
                  <span className="text-[10px] text-muted-foreground">{MONTHS[i]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="divide-y divide-border rounded-xl border border-border">
            {ROWS.map((row) => (
              <div key={row.name} className="flex items-center gap-3 px-3 py-2.5">
                <ProviderChip name={row.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{row.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.category} · {row.cycle}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums">{row.amount}</p>
                  <p className="text-xs text-muted-foreground">Renews {row.next}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-warning-border/70 bg-warning-soft p-3">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
            <p className="text-xs leading-relaxed text-foreground/85">
              <span className="font-semibold">Price increase detected:</span> Spotify Premium rises
              from $11.99 to $12.99 on Nov 2 — that is $12 more per year. Review before it renews.
            </p>
          </div>
        </div>
      </div>

      {/* Floating savings card */}
      <Float
        className="absolute -right-2 -bottom-0 w-52 sm:-right-5 sm:w-60"
        amplitude={6}
        duration={6}
      >
        <div className="rounded-2xl border border-border bg-card p-4 shadow-raised">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <PiggyBank className="size-[18px]" />
            </span>
            <p className="text-xs font-semibold tracking-[0.06em] text-muted-foreground uppercase">
              Savings found
            </p>
          </div>
          <p className="mt-2.5 font-display text-2xl font-semibold tracking-[-0.01em] tabular-nums">
            $26<span className="text-sm font-medium text-muted-foreground">/mo</span>
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Switch Notion to annual billing and drop a duplicate storage plan.
          </p>
        </div>
      </Float>
    </div>
  );
}
