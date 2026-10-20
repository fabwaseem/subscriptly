"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Repeat } from "@/components/icons";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { DialogBrandHeader } from "@/components/signature";
import { SubscriptionForm, type SelectOption } from "@/components/subscription-form";
import type { PaymentItem } from "@/components/payments-manager";
import { cn } from "@/lib/utils";
import {
  buildConversionDefaults,
  CONVERSION_PRESETS,
  type ConversionPreset,
} from "@/lib/convert-payment";
import { convertOneTimePaymentAction } from "@/app/app/payments/actions";

const PRESET_ORDER: ConversionPreset[] = ["monthly", "quarterly", "yearly"];

/**
 * Convert a one-time payment into a subscription. The subscription form is
 * the app's standard one, prefilled from the payment; the only choice made
 * here is how often it renews (quick picks, Yearly by default). Confirming
 * creates the subscription through the standard path and removes the
 * one-time payment — a conversion, not a copy. Cancelling changes nothing.
 */
export function ConvertPaymentDialog({
  payment,
  categories,
  paymentMethods,
  open,
  onOpenChange,
}: {
  payment: PaymentItem;
  categories: SelectOption[];
  paymentMethods: SelectOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [preset, setPreset] = useState<ConversionPreset>("yearly");

  const defaults = useMemo(
    () => buildConversionDefaults(payment, preset),
    [payment, preset],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogBrandHeader
          icon={Repeat}
          title="Convert to subscription"
          description={`“${payment.name}” becomes a subscription and leaves one-time payments — no double counting.`}
        />
        <div className="shrink-0 border-b px-6 py-4">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            How often does it renew?
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-3">
            <div className="inline-flex gap-1 rounded-full bg-muted p-1" role="group" aria-label="Renewal interval">
              {PRESET_ORDER.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPreset(key)}
                  aria-pressed={preset === key}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-[13px] transition-colors",
                    preset === key
                      ? "bg-background font-medium text-foreground shadow-card"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {CONVERSION_PRESETS[key].label}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              First renewal:{" "}
              <span className="font-medium text-foreground">
                {format(new Date(`${defaults.billingAnchor}T00:00:00Z`), "MMM d, yyyy")}
              </span>{" "}
              — editable below.
            </p>
          </div>
        </div>
        <SubscriptionForm
          key={`${payment.id}-${preset}`}
          defaults={defaults}
          categories={categories}
          paymentMethods={paymentMethods}
          submitLabel="Convert to subscription"
          successMessage="Converted to a subscription"
          onSubmit={(values) => convertOneTimePaymentAction(payment.id, values)}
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
