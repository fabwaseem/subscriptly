import { parseBearerKey } from "../api-key-format";
import { authenticateApiKey } from "../services/api-keys";

/**
 * The authenticated agent identity for one request. Every agent operation
 * runs with `userId` from the presented API key — never from client input —
 * and every service call is scoped by it.
 */
export interface AgentContext {
  userId: string;
  apiKeyId: string;
  apiKeyName: string;
  keyPrefix: string;
  source: "mcp" | "api";
}

export async function authenticateAgentRequest(
  request: Request,
  source: "mcp" | "api",
): Promise<AgentContext | null> {
  const presented = parseBearerKey(request.headers.get("authorization"));
  if (!presented) return null;
  const auth = await authenticateApiKey(presented);
  if (!auth) return null;
  return {
    userId: auth.userId,
    apiKeyId: auth.apiKeyId,
    apiKeyName: auth.apiKeyName,
    keyPrefix: auth.keyPrefix,
    source,
  };
}
