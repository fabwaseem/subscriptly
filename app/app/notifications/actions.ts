"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import * as notifications from "@/lib/services/notifications";

export async function markNotificationReadAction(id: string): Promise<void> {
  const user = await requireUser();
  await notifications.markNotificationRead(user.id, id);
  revalidatePath("/app/notifications");
  revalidatePath("/app");
}

export async function markAllNotificationsReadAction(): Promise<void> {
  const user = await requireUser();
  await notifications.markAllNotificationsRead(user.id);
  revalidatePath("/app/notifications");
  revalidatePath("/app");
}

export async function deleteNotificationAction(id: string): Promise<void> {
  const user = await requireUser();
  await notifications.deleteNotification(user.id, id);
  revalidatePath("/app/notifications");
  revalidatePath("/app");
}

export async function regenerateNotificationsAction(): Promise<void> {
  const user = await requireUser();
  await notifications.ensureNotifications(user.id);
  revalidatePath("/app/notifications");
}
