import { prisma } from "../db";
import type { Prisma } from "../generated/prisma/client";

/**
 * Append-only activity feed. Called inside the same request as the mutation
 * it describes; failures are logged but never mask the primary operation.
 */
export async function logActivity(
  userId: string,
  action: string,
  entityType?: string,
  entityId?: string,
  meta?: Prisma.InputJsonValue,
): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId,
        action,
        entityType: entityType ?? null,
        entityId: entityId ?? null,
        metaJson: meta ?? undefined,
      },
    });
  } catch (error) {
    console.error("[activity] failed to log", action, error);
  }
}
