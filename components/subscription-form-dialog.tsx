"use client";

import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SubscriptionForm, type SelectOption } from "@/components/subscription-form";
import type { SubscriptionInput } from "@/lib/validation";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  /** Remount key so each open (or each edit target) starts from fresh defaults. */
  formKey: string;
  defaults: SubscriptionInput;
  categories: SelectOption[];
  paymentMethods: SelectOption[];
  submitLabel: string;
  onSubmit: (values: SubscriptionInput) => Promise<{ id: string }>;
  /** Create mode: the success toast offers a "View" jump to the new detail page. */
  showViewAction?: boolean;
}

/**
 * The subscription form as a modal — the single way add/edit is presented
 * everywhere (list page via ?new=1 / ?edit=<id>, detail page locally).
 * On save the host page stays put: the dialog closes and the underlying
 * page refreshes so list/dashboard/detail reflect the change in place.
 */
export function SubscriptionFormDialog({
  open,
  onOpenChange,
  title,
  description,
  formKey,
  defaults,
  categories,
  paymentMethods,
  submitLabel,
  onSubmit,
  showViewAction = false,
}: Props) {
  const router = useRouter();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-[22px]">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <SubscriptionForm
          key={formKey}
          defaults={defaults}
          categories={categories}
          paymentMethods={paymentMethods}
          submitLabel={submitLabel}
          onSubmit={onSubmit}
          showViewAction={showViewAction}
          onCancel={() => onOpenChange(false)}
          onSaved={() => {
            onOpenChange(false);
            router.refresh();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
