import { Tag } from "@/components/icons";
import { CategoriesManager } from "@/components/categories-manager";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/session";
import { listCategories } from "@/lib/services/categories";
import { getDashboardData } from "@/lib/services/dashboard";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const user = await requireUser();
  const [categories, dashboard] = await Promise.all([
    listCategories(user.id),
    getDashboardData(user.id),
  ]);

  // Monthly spend + share come from the dashboard's category breakdown —
  // the same normalized math (live subscriptions, base currency) that
  // drives the dashboard donut and analytics, so the numbers always agree.
  const spendByCategory = new Map(
    dashboard.categoryBreakdown
      .filter((entry) => entry.categoryId !== null)
      .map((entry) => [entry.categoryId as string, entry]),
  );

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Tag}
        title="Categories"
        description="Group subscriptions to see where the money goes. Colors drive the dashboard breakdown."
      />
      <CategoriesManager
        currency={dashboard.currency}
        items={categories.map((c) => {
          const spend = spendByCategory.get(c.id);
          return {
            id: c.id,
            name: c.name,
            color: c.color,
            icon: c.icon,
            isDefault: c.isDefault,
            count: c._count.subscriptions,
            monthlyMinor: spend?.monthlyMinor ?? 0,
            share: spend?.share ?? 0,
          };
        })}
      />
    </div>
  );
}
