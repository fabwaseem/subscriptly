"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { preferencesInputSchema } from "@/lib/validation";
import * as preferences from "@/lib/services/preferences";

export async function updatePreferencesAction(raw: unknown): Promise<void> {
  const user = await requireUser();
  const input = preferencesInputSchema.parse(raw);
  await preferences.updatePreferences(user.id, input);
  revalidatePath("/app/settings");
  revalidatePath("/app");
}

export async function deleteAccountAction(): Promise<void> {
  const user = await requireUser();
  // Deleting the user row cascades to subscriptions, categories, payment
  // methods, charges, price history, notifications, preferences, import jobs
  // and activity logs (all relations use onDelete: Cascade).
  await prisma.user.delete({ where: { id: user.id } });
}
