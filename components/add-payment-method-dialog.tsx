"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { CircleAlert } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  EMPTY_PAYMENT_METHOD_FORM,
  PaymentMethodFields,
  paymentMethodPayloadError,
  toPaymentMethodPayload,
  type PaymentMethodFormState,
} from "@/components/payment-method-fields";
import { createPaymentMethodAction } from "@/app/app/manage/actions";
import { errorMessage } from "@/lib/error-messages";

export interface CreatedPaymentMethod {
  id: string;
  name: string;
}

/**
 * Quick "add a payment method" dialog shared by the subscription form and
 * the dashboard getting-started flow. Saves through the exact same server
 * action (and therefore service + validation) as the payment-methods page.
 * On success the caller receives the created method; on failure the error
 * shows inline and the dialog stays open with the input intact.
 */
export function AddPaymentMethodDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (method: CreatedPaymentMethod) => void;
}) {
  const [state, setState] = useState<PaymentMethodFormState>(EMPTY_PAYMENT_METHOD_FORM);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleOpenChange(next: boolean) {
    if (next) {
      setState(EMPTY_PAYMENT_METHOD_FORM);
      setError(null);
    }
    onOpenChange(next);
  }

  function save() {
    const payload = toPaymentMethodPayload(state);
    const validationError = paymentMethodPayloadError(payload);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        const { id } = await createPaymentMethodAction(payload);
        toast.success("Payment method added");
        onCreated?.({ id, name: payload.name.trim() });
        onOpenChange(false);
      } catch (err) {
        setError(errorMessage(err, "Could not save the payment method. Please check the details and try again."));
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">Add payment method</DialogTitle>
          <DialogDescription>
            Only a label and the last 4 digits are stored — never the full card number.
          </DialogDescription>
        </DialogHeader>

        <PaymentMethodFields value={state} onChange={setState} />

        {error && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </p>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={pending}>
            Cancel
          </Button>
          <Button onClick={save} disabled={!state.name.trim() || pending}>
            {pending ? "Saving…" : "Save payment method"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
