import { createHash, randomBytes } from "node:crypto";

/**
 * API key format — pure helpers, no database. Keys look like
 * `subk_<43 base64url chars>`; only the SHA-256 hash is ever stored, and
 * `keyPrefix` (head + last 4) is the only displayable trace of a key.
 */

export const API_KEY_TOKEN_PREFIX = "subk_";

export interface GeneratedApiKey {
  fullKey: string;
  keyHash: string;
  /** Safe-to-display identifier, e.g. "subk_a1b2…wxyz". Never the full key. */
  keyPrefix: string;
}

export function hashApiKey(fullKey: string): string {
  return createHash("sha256").update(fullKey, "utf8").digest("hex");
}

export function generateApiKeyMaterial(): GeneratedApiKey {
  const fullKey = `${API_KEY_TOKEN_PREFIX}${randomBytes(32).toString("base64url")}`;
  return {
    fullKey,
    keyHash: hashApiKey(fullKey),
    keyPrefix: `${fullKey.slice(0, 9)}…${fullKey.slice(-4)}`,
  };
}

export function isApiKeyShape(value: string): boolean {
  return value.startsWith(API_KEY_TOKEN_PREFIX) && value.length >= API_KEY_TOKEN_PREFIX.length + 32;
}

/** Extract the bearer token from an Authorization header value. */
export function parseBearerKey(authorization: string | null | undefined): string | null {
  if (!authorization) return null;
  const match = /^Bearer\s+(.+)$/i.exec(authorization.trim());
  if (!match) return null;
  const token = match[1].trim();
  return isApiKeyShape(token) ? token : null;
}
