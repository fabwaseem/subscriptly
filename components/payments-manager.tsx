"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  CalendarDays,
  CircleAlert,
  CreditCard,
  Pencil,
  Plus,
  Receipt,
  Repeat,
  Trash2,
  Wallet,
} from "@/components/icons";
import { ConvertPaymentDialog } from "@/components/convert-payment-dialog";
import { CATEGORY_ICONS } from "@/components/categories-manager";
import { errorMessage } from "@/lib/error-messages";
import { formatMoney, minorToDecimalString } from "@/lib/money";
import { oneTimePaymentInputSchema } from "@/lib/validation";
import { CURRENCIES } from "@/lib/constants";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { BrandDialogContent, IconTile, SectionLabel } from "@/components/signature";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  createOneTimePaymentAction,
  deleteOneTimePaymentAction,
  updateOneTimePaymentAction,
} from "@/app/app/payments/actions";

export interface PaymentItem {
  id: string;
  name: string;
  vendor: string | null;
  amountMinor: number;
  currency: string;
  /** ISO timestamp. */
  paidAt: string;
  notes: string | null;
  tags: string[];
  category: { id: string; name: string; color: string; icon: string | null } | null;
  paymentMethod: { id: string; name: string; last4: string | null } | null;
}

export interface PaymentSummary {
  currency: string;
  thisMonthMinor: number;
  allTimeMinor: number;
  thisMonthCount: number;
  allTimeCount: number;
  otherCurrencies: { currency: string; thisMonthMinor: number; allTimeMinor: number }[];
}

export interface PaymentCategoryOption {
  id: string;
  name: string;
}

export interface PaymentMethodOption {
  id: string;
  name: string;
  last4: string | null;
}

const NONE = "__none";

interface FormState {
  name: string;
  vendor: string;
  amount: string;
  currency: string;
  paidAt: string;
  categoryId: string;
  paymentMethodId: string;
  notes: string;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function monthLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  );
}

export function PaymentsManager({
  items,
  summary,
  categories,
  paymentMethods,
  defaultCurrency,
}: {
  items: PaymentItem[];
  summary: PaymentSummary;
  categories: PaymentCategoryOption[];
  paymentMethods: PaymentMethodOption[];
  defaultCurrency: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PaymentItem | null>(null);
  const [deleting, setDeleting] = useState<PaymentItem | null>(null);
  const [converting, setConverting] = useState<PaymentItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>({
    name: "",
    vendor: "",
    amount: "",
    currency: defaultCurrency,
    paidAt: todayIso(),
    categoryId: NONE,
    paymentMethodId: NONE,
    notes: "",
  });

  const groups = useMemo(() => {
    const byMonth = new Map<string, PaymentItem[]>();
    for (const item of items) {
      const key = item.paidAt.slice(0, 7);
      const list = byMonth.get(key) ?? [];
      list.push(item);
      byMonth.set(key, list);
    }
    return [...byMonth.entries()];
  }, [items]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function openCreate() {
    setEditing(null);
    setError(null);
    setForm({
      name: "",
      vendor: "",
      amount: "",
      currency: defaultCurrency,
      paidAt: todayIso(),
      categoryId: NONE,
      paymentMethodId: NONE,
      notes: "",
    });
    setDialogOpen(true);
  }

  function openEdit(item: PaymentItem) {
    setEditing(item);
    setError(null);
    setForm({
      name: item.name,
      vendor: item.vendor ?? "",
      amount: minorToDecimalString(item.amountMinor, item.currency),
      currency: item.currency,
      paidAt: item.paidAt.slice(0, 10),
      categoryId: item.category?.id ?? NONE,
      paymentMethodId: item.paymentMethod?.id ?? NONE,
      notes: item.notes ?? "",
    });
    setDialogOpen(true);
  }

  function save() {
    const parsed = oneTimePaymentInputSchema.safeParse({
      name: form.name,
      vendor: form.vendor || null,
      amount: form.amount,
      currency: form.currency,
      paidAt: form.paidAt,
      categoryId: form.categoryId === NONE ? null : form.categoryId,
      paymentMethodId: form.paymentMethodId === NONE ? null : form.paymentMethodId,
      notes: form.notes || null,
      tags: [],
    });
    if (!parsed.success) {
      setError(errorMessage(parsed.error, "Please check the payment details and try again."));
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        if (editing) {
          await updateOneTimePaymentAction(editing.id, parsed.data);
          toast.success("Payment updated");
        } else {
          await createOneTimePaymentAction(parsed.data);
          toast.success("Payment added");
        }
        setDialogOpen(false);
        router.refresh();
      } catch (err) {
        setError(errorMessage(err, "Could not save the payment. Please try again."));
      }
    });
  }

  function remove() {
    if (!deleting) return;
    startTransition(async () => {
      try {
        await deleteOneTimePaymentAction(deleting.id);
        toast.success("Payment deleted");
        setDeleting(null);
        router.refresh();
      } catch (err) {
        toast.error(errorMessage(err, "Could not delete the payment. Please try again."));
      }
    });
  }

  return (
    <div className="space-y-5">
      {/* Summary strip — base currency only; other currencies listed apart. */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="flex items-center gap-3.5 py-1">
            <IconTile icon={CalendarDays} size="lg" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">One-time this month</p>
              <p className="font-display text-[24px] leading-tight font-semibold tracking-[-0.02em] tabular-nums">
                {formatMoney(summary.thisMonthMinor, summary.currency)}
              </p>
              <p className="text-xs text-muted-foreground">
                {summary.thisMonthCount} payment{summary.thisMonthCount === 1 ? "" : "s"}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3.5 py-1">
            <IconTile icon={Wallet} size="lg" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">All time</p>
              <p className="font-display text-[24px] leading-tight font-semibold tracking-[-0.02em] tabular-nums">
                {formatMoney(summary.allTimeMinor, summary.currency)}
              </p>
              <p className="text-xs text-muted-foreground">
                {summary.allTimeCount} payment{summary.allTimeCount === 1 ? "" : "s"} tracked
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
      {summary.otherCurrencies.length > 0 && (
        <p className="-mt-2 text-xs text-muted-foreground">
          Also recorded:{" "}
          {summary.otherCurrencies
            .map((entry) => `${formatMoney(entry.allTimeMinor, entry.currency)} (${entry.currency})`)
            .join(" · ")}{" "}
          — kept separate, never converted.
        </p>
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {items.length} payment{items.length === 1 ? "" : "s"}
        </p>
        <Button size="sm" onClick={openCreate}>
          <Plus className="mr-1 size-4" /> Add payment
        </Button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center">
          <IconTile icon={Receipt} size="lg" className="mx-auto" />
          <p className="mt-3 font-display text-base font-semibold">No one-time payments yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Setup fees, domain purchases, one-off licenses — record them here so every charge is
            accounted for, without polluting your subscription renewals.
          </p>
          <Button className="mt-4" onClick={openCreate}>
            <Plus className="mr-1.5 size-4" /> Add your first payment
          </Button>
        </div>
      ) : (
        groups.map(([monthKey, monthItems]) => (
          <section key={monthKey} className="space-y-2.5">
            <SectionLabel>{monthLabel(monthKey)}</SectionLabel>
            <Card className="overflow-hidden py-0">
              <ul className="divide-y divide-border">
                {monthItems.map((item) => {
                  const CatIcon = item.category?.icon ? CATEGORY_ICONS[item.category.icon] : undefined;
                  return (
                    <li key={item.id} className="flex items-center gap-3.5 px-4 py-3.5 sm:px-5">
                      {item.category ? (
                        <span
                          className="flex size-10 shrink-0 items-center justify-center rounded-xl text-white"
                          style={{
                            backgroundColor: `color-mix(in srgb, ${item.category.color} 76%, black)`,
                            boxShadow: `inset 0 1px 0 rgba(255,255,255,0.35), 0 8px 16px -10px ${item.category.color}`,
                          }}
                          aria-hidden="true"
                        >
                          {CatIcon ? (
                            <CatIcon className="size-5" />
                          ) : (
                            <span className="font-display text-base font-semibold">
                              {item.category.name.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </span>
                      ) : (
                        <IconTile icon={Receipt} />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {item.name}
                          {item.vendor ? (
                            <span className="text-muted-foreground"> · {item.vendor}</span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                          <span>{format(new Date(item.paidAt), "MMM d, yyyy")}</span>
                          {item.category ? (
                            <span className="inline-flex items-center gap-1">
                              <span
                                className="size-1.5 rounded-full"
                                style={{ backgroundColor: item.category.color }}
                                aria-hidden="true"
                              />
                              {item.category.name}
                            </span>
                          ) : null}
                          {item.paymentMethod ? (
                            <span className="inline-flex items-center gap-1">
                              <CreditCard className="size-3" aria-hidden="true" />
                              {item.paymentMethod.name}
                              {item.paymentMethod.last4 ? ` ···· ${item.paymentMethod.last4}` : ""}
                            </span>
                          ) : null}
                        </p>
                      </div>
                      <span className="shrink-0 font-display text-[15px] font-semibold tabular-nums">
                        {formatMoney(item.amountMinor, item.currency)}
                      </span>
                      <div className="flex shrink-0 items-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Convert ${item.name} to a subscription`}
                          title="Convert to subscription"
                          onClick={() => setConverting(item)}
                        >
                          <Repeat className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${item.name}`}
                          onClick={() => openEdit(item)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${item.name}`}
                          onClick={() => setDeleting(item)}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </section>
        ))
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <BrandDialogContent
          icon={Receipt}
          title={editing ? "Edit one-time payment" : "Add one-time payment"}
          description="A single charge that doesn't renew — a fee, a domain, a one-off license."
          footer={
            <>
              <Button variant="ghost" onClick={() => setDialogOpen(false)} disabled={pending}>
                Cancel
              </Button>
              <Button onClick={save} disabled={!form.name.trim() || !form.amount.trim() || pending}>
                {pending ? "Saving…" : editing ? "Save changes" : "Add payment"}
              </Button>
            </>
          }
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="pay-name">Name</FieldLabel>
              <Input
                id="pay-name"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Domain renewal — example.com"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="pay-vendor">Vendor</FieldLabel>
              <Input
                id="pay-vendor"
                value={form.vendor}
                onChange={(e) => set("vendor", e.target.value)}
                placeholder="e.g. Cloudflare Registrar"
              />
            </Field>
            <div className="grid grid-cols-[1fr_120px] gap-3">
              <Field>
                <FieldLabel htmlFor="pay-amount">Amount</FieldLabel>
                <Input
                  id="pay-amount"
                  value={form.amount}
                  onChange={(e) => set("amount", e.target.value)}
                  placeholder="19.00"
                  inputMode="decimal"
                />
              </Field>
              <Field>
                <FieldLabel>Currency</FieldLabel>
                <Select value={form.currency} onValueChange={(v) => set("currency", v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((code) => (
                      <SelectItem key={code} value={code}>
                        {code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="pay-date">Date paid</FieldLabel>
              <Input
                id="pay-date"
                type="date"
                value={form.paidAt}
                onChange={(e) => set("paidAt", e.target.value)}
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel>Category</FieldLabel>
                <Select value={form.categoryId} onValueChange={(v) => set("categoryId", v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>No category</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel>Paid with</FieldLabel>
                <Select value={form.paymentMethodId} onValueChange={(v) => set("paymentMethodId", v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Not linked</SelectItem>
                    {paymentMethods.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name}
                        {m.last4 ? ` ···· ${m.last4}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="pay-notes">Notes</FieldLabel>
              <Textarea
                id="pay-notes"
                value={form.notes}
                onChange={(e) => set("notes", e.target.value)}
                placeholder="Anything worth remembering about this charge"
                rows={3}
              />
            </Field>
          </FieldGroup>

          {error && (
            <p
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0" />
              <span>{error}</span>
            </p>
          )}
        </BrandDialogContent>
      </Dialog>

      {converting && (
        <ConvertPaymentDialog
          payment={converting}
          categories={categories}
          paymentMethods={paymentMethods.map((m) => ({ id: m.id, name: m.name }))}
          open={converting !== null}
          onOpenChange={(open) => !open && setConverting(null)}
        />
      )}

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This one-time payment record will be removed. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={remove}
            >
              Delete payment
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
