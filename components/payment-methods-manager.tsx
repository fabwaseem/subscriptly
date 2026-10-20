"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Landmark, Pencil, Plus, Trash2, Wallet } from "@/components/icons";
import { toast } from "sonner";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  createPaymentMethodAction,
  deletePaymentMethodAction,
  updatePaymentMethodAction,
} from "@/app/app/manage/actions";

export interface PaymentMethodItem {
  id: string;
  name: string;
  type: "CARD" | "BANK" | "PAYPAL" | "OTHER";
  brand: string | null;
  last4: string | null;
  expiryMonth: number | null;
  expiryYear: number | null;
  isDefault: boolean;
  count: number;
}

const TYPE_ICONS = { CARD: CreditCard, BANK: Landmark, PAYPAL: Wallet, OTHER: Wallet } as const;

export function PaymentMethodsManager({ items }: { items: PaymentMethodItem[] }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PaymentMethodItem | null>(null);
  const [deleting, setDeleting] = useState<PaymentMethodItem | null>(null);

  const [name, setName] = useState("");
  const [type, setType] = useState<PaymentMethodItem["type"]>("CARD");
  const [brand, setBrand] = useState("");
  const [last4, setLast4] = useState("");
  const [expiryMonth, setExpiryMonth] = useState("");
  const [expiryYear, setExpiryYear] = useState("");
  const [isDefault, setIsDefault] = useState(false);

  function fill(item: PaymentMethodItem | null) {
    setEditing(item);
    setName(item?.name ?? "");
    setType(item?.type ?? "CARD");
    setBrand(item?.brand ?? "");
    setLast4(item?.last4 ?? "");
    setExpiryMonth(item?.expiryMonth ? String(item.expiryMonth) : "");
    setExpiryYear(item?.expiryYear ? String(item.expiryYear) : "");
    setIsDefault(item?.isDefault ?? false);
    setDialogOpen(true);
  }

  function save() {
    const payload = {
      name,
      type,
      brand: brand || null,
      last4: last4 || null,
      expiryMonth: expiryMonth ? Number(expiryMonth) : null,
      expiryYear: expiryYear ? Number(expiryYear) : null,
      isDefault,
    };
    startTransition(async () => {
      try {
        if (editing) {
          await updatePaymentMethodAction(editing.id, payload);
          toast.success("Payment method updated");
        } else {
          await createPaymentMethodAction(payload);
          toast.success("Payment method added");
        }
        setDialogOpen(false);
        router.refresh();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not save payment method");
      }
    });
  }

  function remove() {
    if (!deleting) return;
    startTransition(async () => {
      try {
        await deletePaymentMethodAction(deleting.id);
        toast.success("Payment method removed");
        setDeleting(null);
        router.refresh();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not remove payment method");
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {items.length} payment method{items.length === 1 ? "" : "s"} · only labels and last-4 digits are stored, never full card numbers.
        </p>
        <Button size="sm" onClick={() => fill(null)}>
          <Plus className="mr-1 size-4" /> Add method
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const Icon = TYPE_ICONS[item.type];
          return (
            <Card key={item.id}>
              <CardContent className="space-y-2 pt-5">
                <div className="flex items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {item.name}
                      {item.isDefault && <Badge variant="secondary" className="ml-2 font-normal">default</Badge>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.brand ? `${item.brand} · ` : ""}
                      {item.expiryMonth && item.expiryYear
                        ? `expires ${String(item.expiryMonth).padStart(2, "0")}/${item.expiryYear}`
                        : item.type.charAt(0) + item.type.slice(1).toLowerCase()}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" aria-label={`Edit ${item.name}`} onClick={() => fill(item)}>
                    <Pencil className="size-4" />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label={`Delete ${item.name}`} onClick={() => setDeleting(item)}>
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Used by {item.count} subscription{item.count === 1 ? "" : "s"}
                </p>
              </CardContent>
            </Card>
          );
        })}
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No payment methods yet. Add one to see which card each subscription charges.
          </p>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit payment method" : "Add payment method"}</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="pm-name">Label *</FieldLabel>
              <Input id="pm-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Visa ···· 4242" />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel>Type</FieldLabel>
                <Select value={type} onValueChange={(v) => setType(v as PaymentMethodItem["type"])}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CARD">Card</SelectItem>
                    <SelectItem value="BANK">Bank account</SelectItem>
                    <SelectItem value="PAYPAL">PayPal</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="pm-brand">Brand</FieldLabel>
                <Input id="pm-brand" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Visa" />
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Field>
                <FieldLabel htmlFor="pm-last4">Last 4</FieldLabel>
                <Input id="pm-last4" value={last4} maxLength={4} onChange={(e) => setLast4(e.target.value.replace(/\D/g, ""))} placeholder="4242" />
              </Field>
              <Field>
                <FieldLabel htmlFor="pm-month">Exp. month</FieldLabel>
                <Input id="pm-month" value={expiryMonth} maxLength={2} onChange={(e) => setExpiryMonth(e.target.value.replace(/\D/g, ""))} placeholder="08" />
              </Field>
              <Field>
                <FieldLabel htmlFor="pm-year">Exp. year</FieldLabel>
                <Input id="pm-year" value={expiryYear} maxLength={4} onChange={(e) => setExpiryYear(e.target.value.replace(/\D/g, ""))} placeholder="2028" />
              </Field>
            </div>
            <Field orientation="horizontal">
              <Switch checked={isDefault} onCheckedChange={setIsDefault} id="pm-default" />
              <FieldLabel htmlFor="pm-default">Default payment method</FieldLabel>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={!name.trim()}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Subscriptions using it will show “no payment method”. Their billing is not affected —
              Subscriptly only records which method you use.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={remove}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
