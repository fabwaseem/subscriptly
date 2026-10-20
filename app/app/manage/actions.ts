"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { categoryInputSchema, paymentMethodInputSchema } from "@/lib/validation";
import * as categories from "@/lib/services/categories";
import * as paymentMethods from "@/lib/services/payment-methods";

export async function createCategoryAction(raw: unknown) {
  const user = await requireUser();
  const input = categoryInputSchema.parse(raw);
  const created = await categories.createCategory(user.id, input);
  revalidatePath("/app/categories");
  revalidatePath("/app/subscriptions");
  return { id: created.id };
}

export async function updateCategoryAction(id: string, raw: unknown) {
  const user = await requireUser();
  const input = categoryInputSchema.parse(raw);
  await categories.updateCategory(user.id, id, input);
  revalidatePath("/app/categories");
  revalidatePath("/app/subscriptions");
  revalidatePath("/app");
}

export async function deleteCategoryAction(id: string) {
  const user = await requireUser();
  await categories.deleteCategory(user.id, id);
  revalidatePath("/app/categories");
  revalidatePath("/app/subscriptions");
  revalidatePath("/app");
}

export async function createPaymentMethodAction(raw: unknown) {
  const user = await requireUser();
  const input = paymentMethodInputSchema.parse(raw);
  const created = await paymentMethods.createPaymentMethod(user.id, input);
  revalidatePath("/app/payment-methods");
  revalidatePath("/app/subscriptions");
  return { id: created.id };
}

export async function updatePaymentMethodAction(id: string, raw: unknown) {
  const user = await requireUser();
  const input = paymentMethodInputSchema.parse(raw);
  await paymentMethods.updatePaymentMethod(user.id, id, input);
  revalidatePath("/app/payment-methods");
  revalidatePath("/app/subscriptions");
}

export async function deletePaymentMethodAction(id: string) {
  const user = await requireUser();
  await paymentMethods.deletePaymentMethod(user.id, id);
  revalidatePath("/app/payment-methods");
  revalidatePath("/app/subscriptions");
}
