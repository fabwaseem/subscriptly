import { prisma } from "../db";
import type { Prisma } from "../generated/prisma/client";
import { applyActivityContext, getActivityContext } from "./activity-context";

/**
 * Append-only activity feed. Called inside the same request as the mutation
 * it describes; failures are logged but never mask the primary operation.
 * When the mutation was performed by an AI agent (see activity-context.ts),
 * the agent's identity is merged into the entry's meta automatically.
 */
export async function logActivity(
  userId: string,
  action: string,
  entityType?: string,
  entityId?: string,
  meta?: Prisma.InputJsonValue,
): Promise<void> {
  try {
    const mergedMeta = applyActivityContext(meta, getActivityContext());
    await prisma.activityLog.create({
      data: {
        userId,
        action,
        entityType: entityType ?? null,
        entityId: entityId ?? null,
        metaJson: mergedMeta ?? undefined,
      },
    });
  } catch (error) {
    console.error("[activity] failed to log", action, error);
  }
}
