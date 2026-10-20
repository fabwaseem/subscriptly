import type { ReactNode } from "react";
import Link from "next/link";
import { Plus, ReceiptText } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import {
  SubscriptionsExplorer,
  type SubItem,
} from "@/components/subscriptions-explorer";
import {
  SubscriptionsPageDialog,
  type SubscriptionDialogData,
} from "@/components/subscriptions-page-dialog";
import { requireUser } from "@/lib/session";
import { listCategories } from "@/lib/services/categories";
import { listPaymentMethods } from "@/lib/services/payment-methods";
import { getPreferences } from "@/lib/services/preferences";
import { getSubscription, listSubscriptions } from "@/lib/services/subscriptions";
import type { SubscriptionInput } from "@/lib/validation";
import { createSubscriptionAction, updateSubscriptionAction } from "./actions";
import { blankSubscriptionDefaults, subscriptionToFormDefaults } from "./form-data";

export const metadata = { title: "Subscriptions" };

export default async function SubscriptionsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string; edit?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const [subs, categories] = await Promise.all([
    listSubscriptions(user.id, { includeArchived: true }),
    listCategories(user.id),
  ]);

  const items: SubItem[] = subs.map((sub) => ({
    id: sub.id,
    name: sub.name,
    provider: sub.provider,
    amountMinor: sub.amountMinor,
    currency: sub.currency,
    intervalCount: sub.intervalCount,
    intervalUnit: sub.intervalUnit,
    status: sub.status,
    tags: sub.tags,
    categoryId: sub.categoryId,
    categoryName: sub.category?.name ?? null,
    categoryColor: sub.category?.color ?? null,
    paymentName: sub.paymentMethod?.name ?? null,
    nextBillingISO: sub.nextBillingDate?.toISOString() ?? null,
    daysUntil: sub.daysUntilNextBilling,
    monthlyMinor: sub.monthlyMinor,
    yearlyMinor: sub.yearlyMinor,
    archived: sub.archivedAt !== null,
  }));

  // Add/edit happen in a modal hosted here. Every trigger in the app links
  // to /app/subscriptions?new=1 or ?edit=<id> (the old /new and /[id]/edit
  // pages redirect to these params — see next.config redirects).
  let dialog: ReactNode = null;
  const editId = typeof params.edit === "string" && params.edit ? params.edit : null;
  const wantCreate = params.new !== undefined;
  if (editId || wantCreate) {
    const paymentMethods = await listPaymentMethods(user.id);
    const options = {
      categories: categories.map((c) => ({ id: c.id, name: c.name })),
      paymentMethods: paymentMethods.map((p) => ({ id: p.id, name: p.name })),
    };

    if (editId) {
      const sub = await getSubscription(user.id, editId);
      if (sub) {
        const submit = async (values: SubscriptionInput) => {
          "use server";
          return updateSubscriptionAction(editId, values);
        };
        const data: SubscriptionDialogData = {
          defaults: subscriptionToFormDefaults(sub),
          ...options,
          onSubmit: submit,
        };
        dialog = (
          <SubscriptionsPageDialog
            key={`edit-${editId}`}
            mode="edit"
            formKey={editId}
            subscriptionName={sub.name}
            data={data}
          />
        );
      }
    }

    if (!dialog && wantCreate) {
      const prefs = await getPreferences(user.id);
      const data: SubscriptionDialogData = {
        defaults: blankSubscriptionDefaults(prefs.currency),
        ...options,
        onSubmit: createSubscriptionAction,
      };
      dialog = (
        <SubscriptionsPageDialog key="new" mode="create" formKey="new" data={data} />
      );
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        icon={ReceiptText}
        title="Subscriptions"
        description={`${items.filter((i) => !i.archived).length} tracked · click a row for details, charges and price history.`}
        actions={
          <Button asChild>
            <Link href="/app/subscriptions?new=1">
              <Plus className="mr-1 size-4" /> Add subscription
            </Link>
          </Button>
        }
      />
      <SubscriptionsExplorer
        items={items}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      />
      {dialog}
    </div>
  );
}
