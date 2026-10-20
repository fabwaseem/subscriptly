import Link from "next/link";
import { Plus } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import {
  SubscriptionsExplorer,
  type SubItem,
} from "@/components/subscriptions-explorer";
import { requireUser } from "@/lib/session";
import { listCategories } from "@/lib/services/categories";
import { listSubscriptions } from "@/lib/services/subscriptions";

export const metadata = { title: "Subscriptions" };

export default async function SubscriptionsPage() {
  const user = await requireUser();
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

  return (
    <div className="space-y-5">
      <PageHeader
        title="Subscriptions"
        description={`${items.filter((i) => !i.archived).length} tracked · click a row for details, charges and price history.`}
        actions={
          <Button asChild>
            <Link href="/app/subscriptions/new">
              <Plus className="mr-1 size-4" /> Add subscription
            </Link>
          </Button>
        }
      />
      <SubscriptionsExplorer
        items={items}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      />
    </div>
  );
}
