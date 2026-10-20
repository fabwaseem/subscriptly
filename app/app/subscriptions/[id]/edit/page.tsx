import { notFound } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SubscriptionForm } from "@/components/subscription-form";
import { minorToDecimalString } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { listCategories } from "@/lib/services/categories";
import { listPaymentMethods } from "@/lib/services/payment-methods";
import { getSubscription } from "@/lib/services/subscriptions";
import type { SubscriptionInput } from "@/lib/validation";
import { updateSubscriptionAction } from "../../actions";

export const metadata = { title: "Edit subscription" };

const isoDate = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

export default async function EditSubscriptionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const [sub, categories, paymentMethods] = await Promise.all([
    getSubscription(user.id, id),
    listCategories(user.id),
    listPaymentMethods(user.id),
  ]);
  if (!sub) notFound();

  const defaults: SubscriptionInput = {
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

  async function submit(values: SubscriptionInput) {
    "use server";
    return updateSubscriptionAction(id, values);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-[22px]">Edit {sub.name}</CardTitle>
          <CardDescription>
            Changing the amount records a price-history entry automatically.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SubscriptionForm
            defaults={defaults}
            categories={categories.map((c) => ({ id: c.id, name: c.name }))}
            paymentMethods={paymentMethods.map((p) => ({ id: p.id, name: p.name }))}
            submitLabel="Save changes"
            onSubmit={submit}
            redirectTo={(savedId) => `/app/subscriptions/${savedId}`}
            cancelHref={`/app/subscriptions/${id}`}
          />
        </CardContent>
      </Card>
    </div>
  );
}
