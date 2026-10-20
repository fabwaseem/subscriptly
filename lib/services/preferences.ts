import { prisma } from "../db";
import type { PreferencesInput } from "../validation";

export async function getPreferences(userId: string) {
  return prisma.userPreferences.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });
}

export async function updatePreferences(userId: string, input: PreferencesInput) {
  return prisma.userPreferences.upsert({
    where: { userId },
    create: { userId, ...input },
    update: { ...input },
  });
}
