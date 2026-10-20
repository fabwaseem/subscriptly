import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { ZodError } from "zod";
import { env } from "../env";
import { runWithActivityContext } from "../services/activity-context";
import { authenticateAgentRequest, type AgentContext } from "./context";
import { rateLimit } from "./rate-limit";
import { agentTools } from "./tools";

/**
 * Subscriptly's MCP server — a stateless Streamable HTTP endpoint, shaped
 * after benchline's, with one fundamental difference: benchline's tools are
 * public utilities, these operate on ONE user's private data. Every request
 * must carry that user's API key (`Authorization: Bearer subk_…`); the key
 * resolves to a userId and every tool runs scoped to it. Mutations are
 * written to the account's activity log with the agent's identity (see
 * lib/services/activity-context.ts).
 */

const RATE_LIMIT_PER_MINUTE = 120;

function originAllowed(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  const host = request.headers.get("host");
  if (host && url.host === host) return true;
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") return true;
  return origin === env.NEXT_PUBLIC_APP_URL;
}

function messageOf(error: unknown) {
  if (error instanceof ZodError) {
    return error.issues
      .map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`)
      .join("; ");
  }
  return error instanceof Error ? error.message : "The tool failed.";
}

function jsonRpcError(status: number, message: string, headers?: Record<string, string>) {
  return Response.json(
    { jsonrpc: "2.0", error: { code: -32000, message }, id: null },
    { status, headers: { "cache-control": "no-store", ...headers } },
  );
}

function createServer(ctx: AgentContext) {
  const server = new McpServer({ name: "subscriptly", version: "1.0.0" });
  for (const tool of agentTools) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.inputSchema,
        outputSchema: tool.outputSchema,
        annotations: {
          readOnlyHint: tool.readOnly,
          destructiveHint: tool.destructive ?? false,
          idempotentHint: !tool.destructive,
          openWorldHint: false,
        },
      },
      async (args) => {
        try {
          const result = await runWithActivityContext(
            { source: "mcp", tool: tool.name, apiKeyName: ctx.apiKeyName },
            () => tool.run(ctx, args),
          );
          const structured = tool.outputSchema.parse(result) as Record<string, unknown>;
          return {
            content: [{ type: "text" as const, text: JSON.stringify(structured) }],
            structuredContent: structured,
          };
        } catch (error) {
          return { isError: true, content: [{ type: "text" as const, text: messageOf(error) }] };
        }
      },
    );
  }
  return server;
}

export async function handleMcpRequest(request: Request): Promise<Response> {
  if (!originAllowed(request)) {
    return jsonRpcError(403, "Origin is not allowed.");
  }
  if (request.method !== "POST") {
    return new Response("Method not allowed", {
      status: 405,
      headers: { allow: "POST", "cache-control": "no-store" },
    });
  }

  const ctx = await authenticateAgentRequest(request, "mcp");
  if (!ctx) {
    return jsonRpcError(
      401,
      "Unauthorized. Send your Subscriptly API key as an Authorization: Bearer <key> header. Create one in Settings → AI agents & API keys.",
    );
  }

  const limit = rateLimit(`mcp:${ctx.apiKeyId}`, RATE_LIMIT_PER_MINUTE, 60_000);
  if (!limit.ok) {
    return jsonRpcError(429, "Too many requests.", {
      "retry-after": String(limit.retryAfterSeconds),
    });
  }

  const server = createServer(ctx);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  return transport.handleRequest(request);
}
