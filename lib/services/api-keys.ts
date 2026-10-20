import { timingSafeEqual } from "node:crypto";
import { prisma } from "../db";
import {
  generateApiKeyMaterial,
  hashApiKey,
  isApiKeyShape,
} from "../api-key-format";

/**
 * API keys for AI-agent access (MCP + REST). A key is a bearer credential
 * scoped to exactly one user: every agent query is made with the userId the
 * key resolves to, so a key can never see or touch another account's data.
 *
 * Only the SHA-256 hash of a key is stored (see lib/api-key-format.ts). The
 * full key is returned exactly once, at creation time, and can never be
 * recovered afterwards.
 */

export {
  API_KEY_TOKEN_PREFIX,
  generateApiKeyMaterial,
  hashApiKey,
  isApiKeyShape,
  parseBearerKey,
  type GeneratedApiKey,
} from "../api-key-format";

/** Touch lastUsedAt at most once per hour per key (avoids a write per call). */
const LAST_USED_THROTTLE_MS = 60 * 60 * 1000;

function hashesEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function createApiKey(userId: string, name: string) {
  const material = generateApiKeyMaterial();
  const record = await prisma.apiKey.create({
    data: {
      userId,
      name,
      keyHash: material.keyHash,
      keyPrefix: material.keyPrefix,
    },
  });
  // The full key leaves the server exactly once — in this return value.
  return { record, fullKey: material.fullKey };
}

export async function listApiKeys(userId: string) {
  return prisma.apiKey.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      keyPrefix: true,
      lastUsedAt: true,
      revokedAt: true,
      createdAt: true,
    },
  });
}

export async function revokeApiKey(userId: string, id: string) {
  const result = await prisma.apiKey.updateMany({
    where: { id, userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (result.count === 0) throw new Error("API key not found");
}

export interface AuthenticatedApiKey {
  userId: string;
  apiKeyId: string;
  apiKeyName: string;
  keyPrefix: string;
}

/**
 * Resolve a presented key to its owner. Returns null for anything that is
 * not a live key: malformed, unknown, or revoked all look identical (401).
 */
export async function authenticateApiKey(fullKey: string): Promise<AuthenticatedApiKey | null> {
  if (!isApiKeyShape(fullKey)) return null;
  const record = await prisma.apiKey.findUnique({ where: { keyHash: hashApiKey(fullKey) } });
  if (!record || record.revokedAt) return null;
  // The lookup already matched on the hash; re-compare in constant time as
  // defence in depth against any future non-unique lookup path.
  if (!hashesEqual(record.keyHash, hashApiKey(fullKey))) return null;

  if (!record.lastUsedAt || Date.now() - record.lastUsedAt.getTime() > LAST_USED_THROTTLE_MS) {
    // Fire-and-forget: last-used bookkeeping must never fail the request.
    prisma.apiKey
      .update({ where: { id: record.id }, data: { lastUsedAt: new Date() } })
      .catch(() => undefined);
  }

  return {
    userId: record.userId,
    apiKeyId: record.id,
    apiKeyName: record.name,
    keyPrefix: record.keyPrefix,
  };
}
