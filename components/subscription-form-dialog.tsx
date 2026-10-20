"use client";

import { useRouter } from "next/navigation";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { DialogBrandHeader } from "@/components/signature";
import { ReceiptText } from "@/components/icons";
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
 *
 * Layout: a branded header (icon tile + title + one-line description)
 * over a hairline, a scrolling body, and the form's sticky footer — the
 * form itself renders the scroll region and footer so its Cancel/Submit
 * stay pinned without leaving the <form> element.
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
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogBrandHeader icon={ReceiptText} title={title} description={description} />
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
