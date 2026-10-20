"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  SubscriptionFormDialog,
} from "@/components/subscription-form-dialog";
import type { SelectOption } from "@/components/subscription-form";
import type { SubscriptionInput } from "@/lib/validation";

export interface SubscriptionDialogData {
  defaults: SubscriptionInput;
  categories: SelectOption[];
  paymentMethods: SelectOption[];
  onSubmit: (values: SubscriptionInput) => Promise<{ id: string }>;
}

interface Props {
  mode: "create" | "edit";
  /** Remount identity for the form (e.g. "new" or the subscription id). */
  formKey: string;
  /** Edit mode only: used for the dialog title. */
  subscriptionName?: string;
  data: SubscriptionDialogData;
}

/**
 * Hosts the subscription dialog on the subscriptions list page. The page
 * renders this only when the URL carries ?new=1 or ?edit=<id> (the single
 * mechanism every add/edit trigger across the app links to). Closing the
 * dialog clears the param so a refresh or Back doesn't reopen it.
 */
export function SubscriptionsPageDialog({ mode, formKey, subscriptionName, data }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(true);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      router.replace("/app/subscriptions", { scroll: false });
    }
  }

  return (
    <SubscriptionFormDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={mode === "create" ? "Add subscription" : `Edit ${subscriptionName ?? "subscription"}`}
      description={
        mode === "create"
          ? "Enter what you pay and when. Subscriptly normalizes every interval to monthly and yearly costs and projects future renewals from the billing date you give."
          : "Changing the amount records a price-history entry automatically."
      }
      formKey={formKey}
      defaults={data.defaults}
      categories={data.categories}
      paymentMethods={data.paymentMethods}
      submitLabel={mode === "create" ? "Add subscription" : "Save changes"}
      onSubmit={data.onSubmit}
      showViewAction={mode === "create"}
    />
  );
}
