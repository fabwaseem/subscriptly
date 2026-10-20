import { minorToDecimalString } from "@/lib/money";
import type { getSubscription } from "@/lib/services/subscriptions";
import type { SubscriptionInput } from "@/lib/validation";

type SubscriptionView = NonNullable<Awaited<ReturnType<typeof getSubscription>>>;

const isoDate = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

/** Blank form defaults for the create dialog (currency from preferences). */
export function blankSubscriptionDefaults(currency: string): SubscriptionInput {
  const today = new Date().toISOString().slice(0, 10);
  return {
    name: "",
    provider: null,
    website: null,
    description: null,
    amount: "",
    currency,
    intervalCount: 1,
    intervalUnit: "MONTH",
    billingAnchor: today,
    startDate: today,
    trialEndsAt: null,
    status: "ACTIVE",
    categoryId: null,
    paymentMethodId: null,
    notes: null,
    tags: [],
  };
}

/** Map an existing subscription onto edit-form defaults. */
export function subscriptionToFormDefaults(sub: SubscriptionView): SubscriptionInput {
  return {
    name: sub.name,
    provider: sub.provider,
    website: sub.website,
    description: sub.description,
    amount: minorToDecimalString(sub.amountMinor, sub.currency),
    currency: sub.currency,
    intervalCount: sub.intervalCount,
    intervalUnit: sub.intervalUnit,
    billingAnchor: isoDate(sub.billingAnchor) ?? "",
    startDate: isoDate(sub.startDate),
    trialEndsAt: isoDate(sub.trialEndsAt),
    status: sub.status,
    categoryId: sub.categoryId,
    paymentMethodId: sub.paymentMethodId,
    notes: sub.notes,
    tags: sub.tags,
  };
}
