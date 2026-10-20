"use client";

import { useId } from "react";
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
import { paymentMethodInputSchema } from "@/lib/validation";

/**
 * Shared state + fields for the payment-method form, used by both the
 * payment-methods manager (create/edit) and the quick add-card dialog, so
 * every surface collects exactly the same fields. Submission always goes
 * through the same server actions in `app/app/manage/actions.ts`.
 */
export type PaymentMethodType = "CARD" | "BANK" | "PAYPAL" | "OTHER";

export interface PaymentMethodFormState {
  name: string;
  type: PaymentMethodType;
  brand: string;
  last4: string;
  expiryMonth: string;
  expiryYear: string;
  isDefault: boolean;
}

export const EMPTY_PAYMENT_METHOD_FORM: PaymentMethodFormState = {
  name: "",
  type: "CARD",
  brand: "",
  last4: "",
  expiryMonth: "",
  expiryYear: "",
  isDefault: false,
};

/** The raw payload shape the payment-method server actions validate. */
export function toPaymentMethodPayload(state: PaymentMethodFormState) {
  const rawYear = state.expiryYear ? Number(state.expiryYear) : null;
  return {
    name: state.name,
    type: state.type,
    brand: state.brand || null,
    last4: state.last4 || null,
    expiryMonth: state.expiryMonth ? Number(state.expiryMonth) : null,
    // Cards print the year as two digits ("27"), so that's what people type;
    // the schema stores the full year. Expand 0–99 to 20xx here, at the one
    // choke point every save path goes through — sending 27 raw used to fail
    // validation server-side and surface as an opaque production error.
    expiryYear: rawYear === null ? null : rawYear < 100 ? 2000 + rawYear : rawYear,
    isDefault: state.isDefault,
  };
}

/**
 * Validate a built payload with the exact schema the server action uses.
 * Returns the joined issue messages, or null when valid — so genuine
 * mistakes surface as readable copy instead of a thrown server error
 * (whose message production builds hide entirely).
 */
export function paymentMethodPayloadError(
  payload: ReturnType<typeof toPaymentMethodPayload>,
): string | null {
  const result = paymentMethodInputSchema.safeParse(payload);
  if (result.success) return null;
  return result.error.issues.map((issue) => issue.message).join(" ");
}

export function PaymentMethodFields({
  value,
  onChange,
}: {
  value: PaymentMethodFormState;
  onChange: (next: PaymentMethodFormState) => void;
}) {
  const uid = useId();
  const set = (patch: Partial<PaymentMethodFormState>) => onChange({ ...value, ...patch });
  const digits = (v: string) => v.replace(/\D/g, "");

  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor={`${uid}-name`}>Label *</FieldLabel>
        <Input
          id={`${uid}-name`}
          value={value.name}
          onChange={(e) => set({ name: e.target.value })}
          placeholder="Visa ···· 4242"
        />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field>
          <FieldLabel>Type</FieldLabel>
          <Select value={value.type} onValueChange={(v) => set({ type: v as PaymentMethodType })}>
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
          <FieldLabel htmlFor={`${uid}-brand`}>Brand</FieldLabel>
          <Input
            id={`${uid}-brand`}
            value={value.brand}
            onChange={(e) => set({ brand: e.target.value })}
            placeholder="Visa"
          />
        </Field>
      </div>
      <div className="grid grid-cols-3 gap-4">
        <Field>
          <FieldLabel htmlFor={`${uid}-last4`}>Last 4</FieldLabel>
          <Input
            id={`${uid}-last4`}
            value={value.last4}
            maxLength={4}
            inputMode="numeric"
            onChange={(e) => set({ last4: digits(e.target.value) })}
            placeholder="4242"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${uid}-month`}>Exp. month</FieldLabel>
          <Input
            id={`${uid}-month`}
            value={value.expiryMonth}
            maxLength={2}
            inputMode="numeric"
            onChange={(e) => set({ expiryMonth: digits(e.target.value) })}
            onBlur={() => {
              // Show the month the way cards print it: "6" becomes "06".
              if (/^\d$/.test(value.expiryMonth)) {
                set({ expiryMonth: value.expiryMonth.padStart(2, "0") });
              }
            }}
            placeholder="08"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${uid}-year`}>Exp. year</FieldLabel>
          <Input
            id={`${uid}-year`}
            value={value.expiryYear}
            maxLength={4}
            inputMode="numeric"
            onChange={(e) => set({ expiryYear: digits(e.target.value) })}
            onBlur={() => {
              // Cards print two digits ("27"); show the full year back so
              // what gets saved is never a surprise.
              if (/^\d{2}$/.test(value.expiryYear)) {
                set({ expiryYear: String(2000 + Number(value.expiryYear)) });
              }
            }}
            placeholder="2028"
          />
        </Field>
      </div>
      <Field orientation="horizontal">
        <Switch
          checked={value.isDefault}
          onCheckedChange={(checked) => set({ isDefault: checked })}
          id={`${uid}-default`}
        />
        <FieldLabel htmlFor={`${uid}-default`}>Default payment method</FieldLabel>
      </Field>
    </FieldGroup>
  );
}
