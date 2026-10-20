"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import {
  chargeInputSchema,
  subscriptionInputSchema,
} from "@/lib/validation";
import type { SubscriptionStatus } from "@/lib/generated/prisma/enums";
import * as subscriptions from "@/lib/services/subscriptions";

/** Server actions for subscription CRUD. Ownership is enforced inside the service. */

function revalidate() {
  revalidatePath("/app/subscriptions");
  revalidatePath("/app");
  revalidatePath("/app/calendar");
  revalidatePath("/app/analytics");
  revalidatePath("/app/savings");
}

export async function createSubscriptionAction(raw: unknown): Promise<{ id: string }> {
  const user = await requireUser();
  const input = subscriptionInputSchema.parse(raw);
  const created = await subscriptions.createSubscription(user.id, input);
  revalidate();
  return { id: created.id };
}

export async function updateSubscriptionAction(id: string, raw: unknown): Promise<{ id: string }> {
  const user = await requireUser();
  const input = subscriptionInputSchema.parse(raw);
  const updated = await subscriptions.updateSubscription(user.id, id, input);
  revalidate();
  return { id: updated.id };
}

export async function deleteSubscriptionAction(id: string): Promise<void> {
  const user = await requireUser();
  await subscriptions.deleteSubscription(user.id, id);
  revalidate();
}

export async function duplicateSubscriptionAction(id: string): Promise<{ id: string }> {
  const user = await requireUser();
  const created = await subscriptions.duplicateSubscription(user.id, id);
  revalidate();
  return { id: created.id };
}

export async function setSubscriptionStatusAction(id: string, status: SubscriptionStatus): Promise<void> {
  const user = await requireUser();
  await subscriptions.setSubscriptionStatus(user.id, id, status);
  revalidate();
}

export async function setSubscriptionArchivedAction(id: string, archived: boolean): Promise<void> {
  const user = await requireUser();
  await subscriptions.setSubscriptionArchived(user.id, id, archived);
  revalidate();
}

export async function bulkSetStatusAction(ids: string[], status: SubscriptionStatus): Promise<{ count: number }> {
  const user = await requireUser();
  const count = await subscriptions.bulkSetStatus(user.id, ids, status);
  revalidate();
  return { count };
}

export async function bulkSetArchivedAction(ids: string[], archived: boolean): Promise<{ count: number }> {
  const user = await requireUser();
  const count = await subscriptions.bulkSetArchived(user.id, ids, archived);
  revalidate();
  return { count };
}

export async function recordChargeAction(
  subscriptionId: string,
  raw: unknown,
): Promise<void> {
  const user = await requireUser();
  const input = chargeInputSchema.parse(raw);
  await subscriptions.recordCharge(user.id, subscriptionId, input);
  revalidate();
}
