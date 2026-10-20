"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { oneTimePaymentInputSchema } from "@/lib/validation";
import * as payments from "@/lib/services/one-time-payments";

export async function createOneTimePaymentAction(raw: unknown) {
  const user = await requireUser();
  const input = oneTimePaymentInputSchema.parse(raw);
  const created = await payments.createOneTimePayment(user.id, input);
  revalidatePath("/app/payments");
  revalidatePath("/app");
  return { id: created.id };
}

export async function updateOneTimePaymentAction(id: string, raw: unknown) {
  const user = await requireUser();
  const input = oneTimePaymentInputSchema.parse(raw);
  await payments.updateOneTimePayment(user.id, id, input);
  revalidatePath("/app/payments");
  revalidatePath("/app");
}

export async function deleteOneTimePaymentAction(id: string) {
  const user = await requireUser();
  await payments.deleteOneTimePayment(user.id, id);
  revalidatePath("/app/payments");
  revalidatePath("/app");
}
