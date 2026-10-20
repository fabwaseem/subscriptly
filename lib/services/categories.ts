import { prisma } from "../db";
import { DEFAULT_CATEGORIES } from "../constants";
import type { CategoryInput } from "../validation";
import { logActivity } from "./activity";

/** Category service — ownership-scoped like every other service. */

export async function listCategories(userId: string) {
  return prisma.category.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    include: { _count: { select: { subscriptions: true } } },
  });
}

export async function ensureDefaultCategories(userId: string) {
  const count = await prisma.category.count({ where: { userId } });
  if (count > 0) return;
  await prisma.category.createMany({
    data: DEFAULT_CATEGORIES.map((c) => ({ userId, name: c.name, color: c.color, icon: c.icon, isDefault: true })),
    skipDuplicates: true,
  });
}

export async function createCategory(userId: string, input: CategoryInput) {
  const created = await prisma.category.create({
    data: { userId, name: input.name, color: input.color, icon: input.icon ?? null },
  });
  await logActivity(userId, "category.created", "category", created.id, { name: created.name });
  return created;
}

export async function updateCategory(userId: string, id: string, input: CategoryInput) {
  const result = await prisma.category.updateMany({
    where: { id, userId },
    data: { name: input.name, color: input.color, icon: input.icon ?? null },
  });
  if (result.count === 0) throw new Error("Category not found");
  await logActivity(userId, "category.updated", "category", id, { name: input.name });
  return prisma.category.findFirst({ where: { id, userId } });
}

export async function deleteCategory(userId: string, id: string) {
  // Subscriptions keep existing; their categoryId is SetNull by the FK.
  const result = await prisma.category.deleteMany({ where: { id, userId } });
  if (result.count === 0) throw new Error("Category not found");
  await logActivity(userId, "category.deleted", "category", id);
}
