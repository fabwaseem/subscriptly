"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  Archive,
  ArchiveRestore,
  Ban,
  CheckCircle2,
  CreditCard,
  LayoutGrid,
  List,
  Pencil,
  Play,
  ReceiptText,
  Search,
  Trash2,
} from "@/components/icons";
import { AddPaymentMethodDialog } from "@/components/add-payment-method-dialog";
import { toast } from "sonner";
import { errorMessage } from "@/lib/error-messages";
import { ProviderChip } from "@/components/provider-chip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { describeInterval } from "@/lib/billing-adapter";
import { formatMoney } from "@/lib/money";
import {
  bulkSetArchivedAction,
  bulkSetStatusAction,
  deleteSubscriptionAction,
} from "@/app/app/subscriptions/actions";

export interface SubItem {
  id: string;
  name: string;
  provider: string | null;
  amountMinor: number;
  currency: string;
  intervalCount: number;
  intervalUnit: "WEEK" | "MONTH" | "QUARTER" | "YEAR";
  status: "ACTIVE" | "TRIAL" | "PAUSED" | "CANCELLED" | "EXPIRED";
  tags: string[];
  categoryId: string | null;
  categoryName: string | null;
  categoryColor: string | null;
  paymentName: string | null;
  nextBillingISO: string | null;
  daysUntil: number | null;
  monthlyMinor: number;
  yearlyMinor: number;
  archived: boolean;
}

const STATUS_STYLES: Record<SubItem["status"], string> = {
  ACTIVE: "border-primary/25 bg-primary/10 text-primary",
  TRIAL: "border-warning-border bg-warning-soft text-warning",
  PAUSED: "border-border bg-muted text-muted-foreground",
  CANCELLED: "border-destructive/25 bg-destructive/10 text-destructive",
  EXPIRED: "border-border bg-muted text-muted-foreground",
};

type SortKey = "nextBilling" | "monthlyDesc" | "monthlyAsc" | "name";

export function SubscriptionsExplorer({
  items,
  categories,
  onMutated,
}: {
  items: SubItem[];
  categories: { id: string; name: string }[];
  /** Called after a bulk/delete action succeeds, so the caller can refresh cached queries. */
  onMutated?: () => void | Promise<void>;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string>("ALL");
  const [categoryId, setCategoryId] = useState<string>("ALL");
  const [sort, setSort] = useState<SortKey>("nextBilling");
  const [view, setView] = useState<"list" | "grid">("list");
  const [showArchived, setShowArchived] = useState(false);
  const [addCardOpen, setAddCardOpen] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = items.filter((item) => {
      if (item.archived !== showArchived) return false;
      if (status !== "ALL" && item.status !== status) return false;
      if (categoryId !== "ALL" && item.categoryId !== categoryId) return false;
      if (q && !`${item.name} ${item.provider ?? ""} ${item.tags.join(" ")}`.toLowerCase().includes(q)) return false;
      return true;
    });
    switch (sort) {
      case "name":
        return rows.sort((a, b) => a.name.localeCompare(b.name));
      case "monthlyDesc":
        return rows.sort((a, b) => b.monthlyMinor - a.monthlyMinor);
      case "monthlyAsc":
        return rows.sort((a, b) => a.monthlyMinor - b.monthlyMinor);
      default:
        return rows.sort((a, b) => {
          if (a.nextBillingISO === null) return 1;
          if (b.nextBillingISO === null) return -1;
          return a.nextBillingISO.localeCompare(b.nextBillingISO);
        });
    }
  }, [items, query, status, categoryId, sort, showArchived]);

  function toggleSelected(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function runBulk(label: string, action: () => Promise<unknown>) {
    startTransition(async () => {
      try {
        await action();
        toast.success(label);
        setSelected(new Set());
        router.refresh();
        await onMutated?.();
      } catch (error) {
        toast.error(errorMessage(error, "Bulk action failed"));
      }
    });
  }

  const selectedIds = [...selected];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, provider, tag…"
            className="h-10 rounded-xl pl-9"
            aria-label="Search subscriptions"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All statuses</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="TRIAL">Trial</SelectItem>
            <SelectItem value="PAUSED">Paused</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
            <SelectItem value="EXPIRED">Expired</SelectItem>
          </SelectContent>
        </Select>
        <Select value={categoryId} onValueChange={setCategoryId}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="nextBilling">Next billing</SelectItem>
            <SelectItem value="monthlyDesc">Cost: high to low</SelectItem>
            <SelectItem value="monthlyAsc">Cost: low to high</SelectItem>
            <SelectItem value="name">Name A–Z</SelectItem>
          </SelectContent>
        </Select>
        <div className="ml-auto flex items-center gap-1">
          <Button
            variant={showArchived ? "secondary" : "ghost"}
            size="sm"
            onClick={() => {
              setShowArchived(!showArchived);
              setSelected(new Set());
            }}
          >
            <Archive className="mr-1 size-4" /> Archived
          </Button>
          <div className="flex items-center gap-0.5 rounded-xl border border-border/70 bg-muted/70 p-0.5 shadow-[inset_0_1px_3px_rgb(22_21_15/0.06)] dark:shadow-[inset_0_1px_3px_rgb(0_0_0/0.3)]">
            <Button
              variant="ghost"
              size="icon"
              aria-label="List view"
              aria-pressed={view === "list"}
              className={view === "list" ? "bg-card shadow-xs hover:bg-card" : "text-muted-foreground"}
              onClick={() => setView("list")}
            >
              <List className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              className={view === "grid" ? "bg-card shadow-xs hover:bg-card" : "text-muted-foreground"}
              onClick={() => setView("grid")}
            >
              <LayoutGrid className="size-4" />
            </Button>
          </div>
        </div>
      </div>

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/25 bg-accent px-3 py-2 text-sm shadow-card">
          <span className="font-medium">
            <span className="mr-1.5 inline-flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground tabular-nums">{selected.size}</span>
            selected
          </span>
          {!showArchived ? (
            <>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => runBulk("Marked active", () => bulkSetStatusAction(selectedIds, "ACTIVE"))}>
                <Play className="mr-1 size-3.5" /> Activate
              </Button>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => runBulk("Marked cancelled (history kept)", () => bulkSetStatusAction(selectedIds, "CANCELLED"))}>
                <Ban className="mr-1 size-3.5" /> Mark cancelled
              </Button>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => runBulk("Archived", () => bulkSetArchivedAction(selectedIds, true))}>
                <Archive className="mr-1 size-3.5" /> Archive
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" disabled={pending} onClick={() => runBulk("Restored", () => bulkSetArchivedAction(selectedIds, false))}>
              <ArchiveRestore className="mr-1 size-3.5" /> Restore
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            className="text-destructive"
            disabled={pending}
            onClick={() =>
              runBulk("Deleted", async () => {
                for (const id of selectedIds) await deleteSubscriptionAction(id);
              })
            }
          >
            <Trash2 className="mr-1 size-3.5" /> Delete
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            Clear
          </Button>
        </div>
      )}

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-14 text-center">
            <span className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <ReceiptText className="size-8" />
            </span>
            <p className="font-display text-lg font-semibold">
              {showArchived ? "No archived subscriptions" : "No subscriptions match"}
            </p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              {items.length === 0
                ? "Add your first subscription to start tracking renewals and costs."
                : "Try a different search or filter."}
            </p>
            {items.length === 0 && !showArchived && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <Button asChild>
                  <Link href="/app/subscriptions?new=1">Add your first subscription</Link>
                </Button>
                <Button variant="outline" onClick={() => setAddCardOpen(true)}>
                  <CreditCard className="mr-1 size-4" /> Add a card first
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ) : view === "list" ? (
        <>
          <div className="space-y-3 md:hidden">
            {filtered.map((item) => (
              <Card key={item.id} className={selected.has(item.id) ? "border-primary/60 shadow-raised" : undefined}>
                <CardContent className="py-1">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      aria-label={`Select ${item.name}`}
                      checked={selected.has(item.id)}
                      onCheckedChange={() => toggleSelected(item.id)}
                      className="mt-1"
                    />
                    <ProviderChip name={item.provider ?? item.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/app/subscriptions/${item.id}`}
                        className="block truncate font-semibold hover:underline"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {describeInterval(item.intervalCount, item.intervalUnit)}
                        {item.categoryName ? ` · ${item.categoryName}` : ""}
                      </p>
                    </div>
                    <Badge variant="outline" className={STATUS_STYLES[item.status]}>
                      {item.status.charAt(0) + item.status.slice(1).toLowerCase()}
                    </Badge>
                    <Button
                      asChild
                      variant="ghost"
                      size="icon"
                      className="size-8 shrink-0"
                      aria-label={`Edit ${item.name}`}
                    >
                      <Link href={`/app/subscriptions?edit=${item.id}`}>
                        <Pencil className="size-4" />
                      </Link>
                    </Button>
                  </div>
                  <div className="mt-3 flex items-end justify-between border-t border-border pt-3">
                    <p className="font-display text-xl font-semibold tracking-[-0.01em] tabular-nums">
                      {formatMoney(item.monthlyMinor, item.currency)}
                      <span className="text-xs font-normal text-muted-foreground">/mo</span>
                    </p>
                    <p className="text-right text-xs text-muted-foreground">
                      {item.nextBillingISO
                        ? `Next billing ${format(new Date(item.nextBillingISO), "MMM d")}`
                        : "No upcoming charge"}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-card shadow-card md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    aria-label="Select all"
                    checked={filtered.every((i) => selected.has(i.id)) && filtered.length > 0}
                    onCheckedChange={(checked) =>
                      setSelected(checked ? new Set(filtered.map((i) => i.id)) : new Set())
                    }
                  />
                </TableHead>
                <TableHead>Subscription</TableHead>
                <TableHead className="hidden md:table-cell">Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden lg:table-cell">Next billing</TableHead>
                <TableHead className="text-right">Per month</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((item) => (
                <TableRow key={item.id} data-state={selected.has(item.id) ? "selected" : undefined}>
                  <TableCell>
                    <Checkbox
                      aria-label={`Select ${item.name}`}
                      checked={selected.has(item.id)}
                      onCheckedChange={() => toggleSelected(item.id)}
                    />
                  </TableCell>
                  <TableCell>
                    <Link href={`/app/subscriptions/${item.id}`} className="flex items-center gap-3">
                      <ProviderChip name={item.provider ?? item.name} size="sm" />
                      <span className="min-w-0">
                        <span className="block truncate font-medium hover:underline">{item.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {describeInterval(item.intervalCount, item.intervalUnit)}
                          {item.paymentName ? ` · ${item.paymentName}` : ""}
                        </span>
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {item.categoryName ? (
                      <span className="inline-flex items-center gap-1.5 text-sm">
                        <span className="size-2 rounded-full" style={{ backgroundColor: item.categoryColor ?? "#888" }} />
                        {item.categoryName}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={STATUS_STYLES[item.status]}>
                      {item.status.charAt(0) + item.status.slice(1).toLowerCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {item.nextBillingISO ? (
                      <span className="text-sm">
                        {format(new Date(item.nextBillingISO), "MMM d, yyyy")}
                        <span className="block text-xs text-muted-foreground">
                          {item.daysUntil === 0 ? "today" : item.daysUntil === 1 ? "tomorrow" : `in ${item.daysUntil} days`}
                        </span>
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatMoney(item.monthlyMinor, item.currency)}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground tabular-nums">
                    {formatMoney(item.amountMinor, item.currency)}
                  </TableCell>
                  <TableCell>
                    <Button
                      asChild
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label={`Edit ${item.name}`}
                    >
                      <Link href={`/app/subscriptions?edit=${item.id}`}>
                        <Pencil className="size-4" />
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </div>
        </>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <Card key={item.id} className={selected.has(item.id) ? "border-primary/60 shadow-raised" : undefined}>
              <CardContent className="space-y-3 pt-5">
                <div className="flex items-start gap-3">
                  <Checkbox
                    aria-label={`Select ${item.name}`}
                    checked={selected.has(item.id)}
                    onCheckedChange={() => toggleSelected(item.id)}
                    className="mt-1"
                  />
                  <ProviderChip name={item.provider ?? item.name} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/app/subscriptions/${item.id}`} className="block truncate font-semibold hover:underline">
                      {item.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {describeInterval(item.intervalCount, item.intervalUnit)}
                      {item.categoryName ? ` · ${item.categoryName}` : ""}
                    </p>
                  </div>
                  <Badge variant="outline" className={STATUS_STYLES[item.status]}>
                    {item.status.charAt(0) + item.status.slice(1).toLowerCase()}
                  </Badge>
                  <Button
                    asChild
                    variant="ghost"
                    size="icon"
                    className="size-8 shrink-0"
                    aria-label={`Edit ${item.name}`}
                  >
                    <Link href={`/app/subscriptions?edit=${item.id}`}>
                      <Pencil className="size-4" />
                    </Link>
                  </Button>
                </div>
                <div className="flex items-end justify-between">
                  <div>
                    <p className="font-display text-2xl font-semibold tracking-[-0.01em] tabular-nums">{formatMoney(item.monthlyMinor, item.currency)}<span className="text-xs font-normal text-muted-foreground">/mo</span></p>
                    <p className="text-xs text-muted-foreground">{formatMoney(item.amountMinor, item.currency)} per charge</p>
                  </div>
                  <p className="text-right text-xs text-muted-foreground">
                    {item.nextBillingISO ? (
                      <>
                        Next billing
                        <span className="block text-sm font-medium text-foreground">
                          {format(new Date(item.nextBillingISO), "MMM d")}
                        </span>
                      </>
                    ) : (
                      <CheckCircle2 className="size-4" />
                    )}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AddPaymentMethodDialog
        open={addCardOpen}
        onOpenChange={setAddCardOpen}
        onCreated={() => router.refresh()}
      />
    </div>
  );
}
