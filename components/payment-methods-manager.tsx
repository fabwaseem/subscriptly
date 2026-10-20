"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Landmark, Pencil, Plus, Trash2, Wallet } from "@/components/icons";
import { toast } from "sonner";
import { errorMessage } from "@/lib/error-messages";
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
import { Dialog } from "@/components/ui/dialog";
import { BrandDialogContent } from "@/components/signature";
import {
  EMPTY_PAYMENT_METHOD_FORM,
  PaymentMethodFields,
  paymentMethodPayloadError,
  toPaymentMethodPayload,
  type PaymentMethodFormState,
} from "@/components/payment-method-fields";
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

  const [formState, setFormState] = useState<PaymentMethodFormState>(EMPTY_PAYMENT_METHOD_FORM);

  function fill(item: PaymentMethodItem | null) {
    setEditing(item);
    setFormState(
      item
        ? {
            name: item.name,
            type: item.type,
            brand: item.brand ?? "",
            last4: item.last4 ?? "",
            expiryMonth: item.expiryMonth ? String(item.expiryMonth) : "",
            expiryYear: item.expiryYear ? String(item.expiryYear) : "",
            isDefault: item.isDefault,
          }
        : EMPTY_PAYMENT_METHOD_FORM,
    );
    setDialogOpen(true);
  }

  function save() {
    const payload = toPaymentMethodPayload(formState);
    const validationError = paymentMethodPayloadError(payload);
    if (validationError) {
      toast.error(validationError);
      return;
    }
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
        toast.error(errorMessage(error, "Could not save payment method"));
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
        toast.error(errorMessage(error, "Could not remove payment method"));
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
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5" />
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
        <BrandDialogContent
          icon={CreditCard}
          title={editing ? "Edit payment method" : "Add payment method"}
          description="Only a label and the last 4 digits are stored — never the full card number."
          className="sm:max-w-md"
          footer={
            <>
              <Button variant="ghost" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={save} disabled={!formState.name.trim()}>Save</Button>
            </>
          }
        >
          <PaymentMethodFields value={formState} onChange={setFormState} />
        </BrandDialogContent>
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
