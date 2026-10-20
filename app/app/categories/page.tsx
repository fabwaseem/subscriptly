import { CategoriesManager } from "@/components/categories-manager";
import { requireUser } from "@/lib/session";
import { listCategories } from "@/lib/services/categories";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const user = await requireUser();
  const categories = await listCategories(user.id);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Categories</h1>
        <p className="text-sm text-muted-foreground">
          Group subscriptions to see where the money goes. Colors drive the dashboard breakdown.
        </p>
      </div>
      <CategoriesManager
        items={categories.map((c) => ({
          id: c.id,
          name: c.name,
          color: c.color,
          icon: c.icon,
          isDefault: c.isDefault,
          count: c._count.subscriptions,
        }))}
      />
    </div>
  );
}
