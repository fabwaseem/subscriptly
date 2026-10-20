"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { EASE_OUT } from "@/components/motion-primitives";
import { ProviderChip } from "@/components/provider-chip";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

export interface RenewalItem {
  key: string;
  subscriptionId: string;
  name: string;
  providerName: string;
  intervalLabel: string;
  categoryName: string | null;
  amountMinor: number;
  currency: string;
  dateLabel: string;
  daysUntil: number;
}

const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const rowVariants = {
  hidden: { opacity: 0, x: -14 },
  show: { opacity: 1, x: 0, transition: { duration: 0.35, ease: EASE_OUT } },
};

/** Soft pulsing dot for renewals due within 3 days. Static when reduced. */
function PulseDot() {
  const reduce = useReducedMotion();
  if (reduce) return <span className="size-1.5 shrink-0 rounded-full bg-warning" />;
  return (
    <motion.span
      aria-hidden
      className="size-1.5 shrink-0 rounded-full bg-warning"
      animate={{ scale: [1, 1.7, 1], opacity: [1, 0.35, 1] }}
      transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

function daysLabel(daysUntil: number): string {
  if (daysUntil === 0) return "Today";
  if (daysUntil === 1) return "Tomorrow";
  return `in ${daysUntil} days`;
}

/** Next renewals as rich rows: monogram chip, schedule, amount, days badge. */
export function RenewalsList({ items }: { items: RenewalItem[] }) {
  const reduce = useReducedMotion();

  const rows = items.map((item) => {
    const urgent = item.daysUntil <= 3;
    return (
      <Link
        key={item.key}
        href={`/app/subscriptions/${item.subscriptionId}`}
        className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-accent"
      >
        <ProviderChip name={item.providerName} size="md" className="rounded-xl" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{item.name}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {item.dateLabel} · {item.intervalLabel}
            {item.categoryName ? ` · ${item.categoryName}` : ""}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-sm font-semibold tabular-nums">
            {formatMoney(item.amountMinor, item.currency)}
          </span>
          <span className="mt-1 flex items-center justify-end gap-1.5">
            {urgent && <PulseDot />}
            <Badge
              variant="outline"
              className={cn(
                "tabular-nums",
                urgent
                  ? "border-warning-border bg-warning-soft text-warning"
                  : "border-border bg-muted/60 text-muted-foreground",
              )}
            >
              {daysLabel(item.daysUntil)}
            </Badge>
          </span>
        </span>
      </Link>
    );
  });

  if (reduce) {
    return (
      <ul className="divide-y">
        {rows.map((row, i) => (
          <li key={items[i].key}>{row}</li>
        ))}
      </ul>
    );
  }

  return (
    <motion.ul
      className="divide-y"
      variants={listVariants}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-40px" }}
    >
      {rows.map((row, i) => (
        <motion.li key={items[i].key} variants={rowVariants}>
          {row}
        </motion.li>
      ))}
    </motion.ul>
  );
}
