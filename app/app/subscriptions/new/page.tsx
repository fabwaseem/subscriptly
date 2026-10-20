import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SubscriptionForm } from "@/components/subscription-form";
import { requireUser } from "@/lib/session";
import { listCategories } from "@/lib/services/categories";
import { listPaymentMethods } from "@/lib/services/payment-methods";
import { getPreferences } from "@/lib/services/preferences";
import type { SubscriptionInput } from "@/lib/validation";
import { createSubscriptionAction } from "../actions";

export const metadata = { title: "Add subscription" };

export default async function NewSubscriptionPage() {
  const user = await requireUser();
  const [categories, paymentMethods, prefs] = await Promise.all([
    listCategories(user.id),
    listPaymentMethods(user.id),
    getPreferences(user.id),
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const defaults: SubscriptionInput = {
    name: "",
    provider: null,
    website: null,
    description: null,
    amount: "",
    currency: prefs.currency,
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

  return (
    <div className="mx-auto max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-[22px]">Add subscription</CardTitle>
          <CardDescription>
            Enter what you pay and when. Subscriptly normalizes every interval to monthly and yearly
            costs and projects future renewals from the billing date you give.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SubscriptionForm
            defaults={defaults}
            categories={categories.map((c) => ({ id: c.id, name: c.name }))}
            paymentMethods={paymentMethods.map((p) => ({ id: p.id, name: p.name }))}
            submitLabel="Add subscription"
            onSubmit={createSubscriptionAction}
            redirectTo={(id) => `/app/subscriptions/${id}`}
            cancelHref="/app/subscriptions"
          />
        </CardContent>
      </Card>
    </div>
  );
}
