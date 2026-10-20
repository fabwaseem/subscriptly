"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { apiKeyInputSchema, preferencesInputSchema } from "@/lib/validation";
import * as apiKeys from "@/lib/services/api-keys";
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

// ---------------------------------------------------------------------------
// AI agents & API keys
// ---------------------------------------------------------------------------

export interface CreatedApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  /** The full key — returned exactly once, from this action only. */
  fullKey: string;
  createdAt: string;
}

export async function createApiKeyAction(raw: unknown): Promise<CreatedApiKey> {
  const user = await requireUser();
  const input = apiKeyInputSchema.parse(raw);
  const { record, fullKey } = await apiKeys.createApiKey(user.id, input.name);
  revalidatePath("/app/settings");
  return {
    id: record.id,
    name: record.name,
    keyPrefix: record.keyPrefix,
    fullKey,
    createdAt: record.createdAt.toISOString(),
  };
}

export async function revokeApiKeyAction(id: string): Promise<void> {
  const user = await requireUser();
  await apiKeys.revokeApiKey(user.id, id);
  revalidatePath("/app/settings");
  revalidatePath("/app");
}
