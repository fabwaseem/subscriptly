import { ZodError } from "zod";
import { authenticateAgentRequest, type AgentContext } from "./context";
import { AgentNotFoundError } from "./operations";
import { rateLimit } from "./rate-limit";

/**
 * Shared plumbing for the /api/v1 REST surface (the ChatGPT Actions /
 * developer-connector surface). Same auth, same operations, same activity
 * tracking as the MCP server — only the wire shape differs.
 */

const RATE_LIMIT_PER_MINUTE = 120;

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function apiJson(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "cache-control": "no-store" } });
}

/** Returns the agent context, or a ready-to-return 401/429 response. */
export async function authenticateRestRequest(request: Request): Promise<AgentContext | Response> {
  const ctx = await authenticateAgentRequest(request, "api");
  if (!ctx) {
    return apiJson(
      {
        error:
          "Unauthorized. Send your Subscriptly API key as an Authorization: Bearer <key> header. Create one in Settings → AI agents & API keys.",
      },
      401,
    );
  }
  const limit = rateLimit(`api:${ctx.apiKeyId}`, RATE_LIMIT_PER_MINUTE, 60_000);
  if (!limit.ok) {
    return Response.json(
      { error: "Too many requests. Slow down and retry shortly." },
      {
        status: 429,
        headers: { "retry-after": String(limit.retryAfterSeconds), "cache-control": "no-store" },
      },
    );
  }
  return ctx;
}

export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ApiError(400, "Request body must be valid JSON.");
  }
}

/** Map any thrown error to the API's JSON error shape. */
export function apiErrorResponse(error: unknown): Response {
  if (error instanceof ApiError) {
    return apiJson({ error: error.message }, error.status);
  }
  if (error instanceof ZodError) {
    return apiJson(
      {
        error: "Invalid input.",
        issues: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      400,
    );
  }
  if (error instanceof AgentNotFoundError) {
    return apiJson({ error: error.message }, 404);
  }
  if (error instanceof Error) {
    if (/not found/i.test(error.message)) {
      return apiJson({ error: error.message }, 404);
    }
    // Domain/validation errors from the services (bad money value, unknown
    // category name, duplicates) are the caller's to fix.
    return apiJson({ error: error.message }, 400);
  }
  return apiJson({ error: "Something went wrong. Please retry." }, 500);
}
