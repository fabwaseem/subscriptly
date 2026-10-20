import { describe, expect, it } from "vitest";
import {
  EMPTY_PAYMENT_METHOD_FORM,
  paymentMethodPayloadError,
  toPaymentMethodPayload,
  type PaymentMethodFormState,
} from "@/components/payment-method-fields";

/**
 * Regression: a user typed the expiry year as it appears on their card
 * ("27"). The raw payload builder used to forward 27 to the server action,
 * whose schema requires a full year (>= 2024) — the save threw a ZodError
 * that production surfaced only as "Minified React error #441". The shared
 * payload builder now expands two-digit years, and the client validates
 * with the same schema before submitting so any remaining mistake shows a
 * readable message instead of a thrown server error.
 */

const base: PaymentMethodFormState = { ...EMPTY_PAYMENT_METHOD_FORM, name: "Sadapay" };

describe("toPaymentMethodPayload", () => {
  it("expands a two-digit expiry year to 20xx", () => {
    const payload = toPaymentMethodPayload({ ...base, expiryMonth: "6", expiryYear: "27" });
    expect(payload.expiryMonth).toBe(6);
    expect(payload.expiryYear).toBe(2027);
    expect(paymentMethodPayloadError(payload)).toBeNull();
  });

  it("keeps a full four-digit year untouched", () => {
    const payload = toPaymentMethodPayload({ ...base, expiryYear: "2028" });
    expect(payload.expiryYear).toBe(2028);
    expect(paymentMethodPayloadError(payload)).toBeNull();
  });

  it("maps empty optional fields to null", () => {
    const payload = toPaymentMethodPayload(base);
    expect(payload.brand).toBeNull();
    expect(payload.last4).toBeNull();
    expect(payload.expiryMonth).toBeNull();
    expect(payload.expiryYear).toBeNull();
    expect(paymentMethodPayloadError(payload)).toBeNull();
  });

  it("flags a short last4 with a readable message before any server call", () => {
    const payload = toPaymentMethodPayload({ ...base, last4: "777" });
    expect(paymentMethodPayloadError(payload)).toMatch(/exactly 4 digits/);
  });

  it("flags an out-of-range month", () => {
    const payload = toPaymentMethodPayload({ ...base, expiryMonth: "13" });
    expect(paymentMethodPayloadError(payload)).not.toBeNull();
  });
});
