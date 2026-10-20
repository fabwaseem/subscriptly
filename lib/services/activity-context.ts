import { AsyncLocalStorage } from "node:async_hooks";
import type { Prisma } from "../generated/prisma/client";

/**
 * Who is performing the mutations in the current request, when the request
 * comes from an AI agent rather than the web UI. The MCP and REST handlers
 * wrap their work in `runWithActivityContext`; the existing services keep
 * calling `logActivity` exactly as before, and the agent identity is merged
 * into the entry's meta there — so agent actions are distinguishable in the
 * activity feed without changing any service signature.
 *
 * This module is deliberately database-free so unit tests can import it
 * (the repo's pattern: importing a module must never require DATABASE_URL).
 */
export interface ActivityContext {
  source: "mcp" | "api";
  /** Tool or operation name, e.g. "create_subscription". */
  tool?: string;
  /** Display name of the API key the agent used (never key material). */
  apiKeyName?: string;
}

const activityContext = new AsyncLocalStorage<ActivityContext>();

export function runWithActivityContext<T>(context: ActivityContext, fn: () => Promise<T>): Promise<T> {
  return activityContext.run(context, fn);
}

export function getActivityContext(): ActivityContext | undefined {
  return activityContext.getStore();
}

/**
 * Merge the ambient agent identity into an entry's meta (pure). Key
 * material is never part of the context, so it can never land in the log.
 */
export function applyActivityContext(
  meta: Prisma.InputJsonValue | undefined,
  context: ActivityContext | undefined,
): Prisma.InputJsonValue | undefined {
  if (!context) return meta;
  const base =
    meta && typeof meta === "object" && !Array.isArray(meta)
      ? (meta as Record<string, unknown>)
      : {};
  return {
    ...base,
    source: context.source,
    ...(context.tool ? { tool: context.tool } : {}),
    ...(context.apiKeyName ? { apiKeyName: context.apiKeyName } : {}),
  } as Prisma.InputJsonValue;
}
