"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown } from "@/components/icons";
import { ProviderChip } from "@/components/provider-chip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/money";

export interface YearlyRow {
  id: string;
  name: string;
  provider: string | null;
  intervalLabel: string;
  amountMinor: number;
  currency: string;
  monthlyMinor: number;
  yearlyMinor: number;
}

type SortKey = "name" | "amountMinor" | "monthlyMinor" | "yearlyMinor";

/**
 * Per-subscription normalized cost table. Monthly/yearly figures are
 * estimates normalized from each subscription's billing interval (the page
 * labels them as such). Defaults to yearly cost, most expensive first.
 */
export function YearlyCostTable({ rows }: { rows: YearlyRow[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("yearlyMinor");
  const [direction, setDirection] = useState<"asc" | "desc">("desc");

  const sorted = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const delta =
        sortKey === "name" ? a.name.localeCompare(b.name) : a[sortKey] - b[sortKey];
      return direction === "desc" ? -delta : delta;
    });
    return copy;
  }, [rows, sortKey, direction]);

  function toggle(key: SortKey) {
    if (key === sortKey) {
      setDirection((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setDirection(key === "name" ? "asc" : "desc");
    }
  }

  const header = (label: string, key: SortKey, className?: string) => (
    <TableHead className={className}>
      <button
        type="button"
        onClick={() => toggle(key)}
        className={cn(
          "inline-flex items-center gap-1 font-medium hover:text-foreground",
          sortKey === key ? "text-foreground" : "text-muted-foreground",
        )}
        aria-sort={sortKey === key ? (direction === "desc" ? "descending" : "ascending") : undefined}
      >
        {label}
        {sortKey === key ? (
          direction === "desc" ? (
            <ArrowDown className="size-3.5" />
          ) : (
            <ArrowUp className="size-3.5" />
          )
        ) : (
          <ArrowUpDown className="size-3.5 opacity-50" />
        )}
      </button>
    </TableHead>
  );

  if (rows.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No live subscriptions.</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          {header("Subscription", "name")}
          <TableHead>Billing</TableHead>
          {header("Per charge", "amountMinor", "text-right [&>button]:ml-auto")}
          {header("Monthly (est.)", "monthlyMinor", "text-right [&>button]:ml-auto")}
          {header("Yearly (est.)", "yearlyMinor", "text-right [&>button]:ml-auto")}
        </TableRow>
      </TableHeader>
      <TableBody>
        {sorted.map((row) => (
          <TableRow key={row.id}>
            <TableCell>
              <Link
                href={`/app/subscriptions/${row.id}`}
                className="flex items-center gap-2.5 hover:underline"
              >
                <ProviderChip name={row.provider ?? row.name} size="sm" />
                <span className="font-medium">{row.name}</span>
              </Link>
            </TableCell>
            <TableCell className="text-muted-foreground">{row.intervalLabel}</TableCell>
            <TableCell className="text-right tabular-nums">
              {formatMoney(row.amountMinor, row.currency)}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {formatMoney(row.monthlyMinor, row.currency)}
            </TableCell>
            <TableCell className="text-right font-medium tabular-nums">
              {formatMoney(row.yearlyMinor, row.currency)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
