import { cache } from "react";
import { prisma } from "../db";
import { Prisma } from "../generated/prisma/client";
import type { PreferencesInput } from "../validation";

/**
 * Preferences are a per-user singleton created lazily on first use, and the
 * app layout and page render in parallel — two first-time upserts for a
 * brand-new user can race: one INSERT wins, the other hits the userId
 * unique constraint (P2002) and would otherwise 500 the page. Absorb that
 * race here so callers never see it.
 */
function isUniqueConstraintViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

async function upsertPreferences(userId: string, data: Partial<PreferencesInput>) {
  try {
    return await prisma.userPreferences.upsert({
      where: { userId },
      create: { userId, ...data },
      update: { ...data },
    });
  } catch (error) {
    if (!isUniqueConstraintViolation(error)) throw error;
    // A concurrent request created the row first — return the winner's row,
    // applying this call's changes on top when it carried any.
    const existing = await prisma.userPreferences.findUnique({ where: { userId } });
    if (existing) {
      return Object.keys(data).length > 0
        ? prisma.userPreferences.update({ where: { userId }, data })
        : existing;
    }
    // The row vanished between the conflict and the read — retry once.
    return prisma.userPreferences.upsert({
      where: { userId },
      create: { userId, ...data },
      update: { ...data },
    });
  }
}

export async function getPreferences(userId: string) {
  return getCachedPreferences(userId);
}

/**
 * The preferences row is read on nearly every app render (layout, dashboard,
 * analytics, settings) — and getPreferences upserts, so each call was a
 * database WRITE. Request-caching collapses a render's reads into a single
 * upsert; the cache lives only for one request, so a later request (or a
 * revalidation after updatePreferences) always sees fresh data.
 */
const getCachedPreferences = cache((userId: string) => upsertPreferences(userId, {}));

export async function updatePreferences(userId: string, input: PreferencesInput) {
  return upsertPreferences(userId, input);
}
