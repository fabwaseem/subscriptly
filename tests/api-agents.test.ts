import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  generateApiKeyMaterial,
  hashApiKey,
  isApiKeyShape,
  parseBearerKey,
} from "@/lib/api-key-format";
import { applyActivityContext } from "@/lib/services/activity-context";
import { buildOpenApiDocument } from "@/lib/agent/openapi";

// The tool registry transitively imports the database client (via the
// services), and lib/env validates at import time. Provide harmless local
// defaults — without overriding a real environment — so the imports load;
// the guarded round-trip below still skips when no database answers.
process.env.DATABASE_URL ??= "postgresql://guarded:guarded@localhost:5432/guarded";
process.env.BETTER_AUTH_SECRET ??= "guarded-test-secret-guarded-test-secret-0123456789";

async function loadTools() {
  const { agentTools } = await import("@/lib/agent/tools");
  return agentTools;
}

/**
 * Agent access (API keys + MCP + REST) — pure contract tests always run;
 * the database-backed round-trip at the bottom is guarded in the repo's
 * established style: it skips when DATABASE_URL is unreachable and proves
 * the full flow (auth, MCP tools, REST, isolation, activity meta) when a
 * database is available.
 */

describe("api key material", () => {
  it("generates subk_ keys whose stored form is only the sha256 hash", () => {
    const material = generateApiKeyMaterial();
    expect(material.fullKey.startsWith("subk_")).toBe(true);
    expect(isApiKeyShape(material.fullKey)).toBe(true);
    expect(material.keyHash).toBe(hashApiKey(material.fullKey));
    expect(material.keyHash).toMatch(/^[0-9a-f]{64}$/);
    expect(material.keyHash).not.toContain(material.fullKey);
    // Display prefix shows the head and last 4 — never the whole key.
    expect(material.keyPrefix.startsWith("subk_")).toBe(true);
    expect(material.keyPrefix).toContain("…");
    expect(material.keyPrefix.endsWith(material.fullKey.slice(-4))).toBe(true);
    expect(material.keyPrefix.length).toBeLessThan(material.fullKey.length);
  });

  it("generates a different key every time", () => {
    const a = generateApiKeyMaterial();
    const b = generateApiKeyMaterial();
    expect(a.fullKey).not.toBe(b.fullKey);
    expect(a.keyHash).not.toBe(b.keyHash);
  });

  it("parses only well-formed Bearer subk_ tokens", () => {
    const { fullKey } = generateApiKeyMaterial();
    expect(parseBearerKey(`Bearer ${fullKey}`)).toBe(fullKey);
    expect(parseBearerKey(`bearer ${fullKey}`)).toBe(fullKey);
    expect(parseBearerKey(null)).toBeNull();
    expect(parseBearerKey(undefined)).toBeNull();
    expect(parseBearerKey("")).toBeNull();
    expect(parseBearerKey(fullKey)).toBeNull(); // missing scheme
    expect(parseBearerKey("Bearer sk_live_somethingelse")).toBeNull();
    expect(parseBearerKey("Bearer subk_short")).toBeNull();
    expect(parseBearerKey("Basic dXNlcjpwYXNz")).toBeNull();
  });
});

describe("agent tool registry contract", () => {
  const NAME = /^[a-z][a-z0-9]*(_[a-z0-9]+)+$/;

  it("every tool is a snake_case verb_noun with a real description", async () => {
    const agentTools = await loadTools();
    const names = agentTools.map((tool) => tool.name);
    expect(new Set(names).size).toBe(names.length);
    for (const tool of agentTools) {
      expect(NAME.test(tool.name), tool.name).toBe(true);
      expect(tool.title.trim().length).toBeGreaterThan(0);
      expect(tool.description.trim().length).toBeGreaterThan(20);
      expect(typeof tool.run).toBe("function");
    }
  });

  it("input and output schemas are zod objects (MCP-compatible)", async () => {
    const agentTools = await loadTools();
    for (const tool of agentTools) {
      for (const schema of [tool.inputSchema, tool.outputSchema]) {
        expect(schema).toBeInstanceOf(z.ZodType);
        const json = z.toJSONSchema(schema) as { type?: unknown };
        expect(json.type, tool.name).toBe("object");
      }
    }
  });

  it("read tools are marked read-only and mutations are not", async () => {
    const agentTools = await loadTools();
    const byName = new Map(agentTools.map((tool) => [tool.name, tool]));
    for (const name of [
      "list_subscriptions",
      "get_subscription",
      "list_categories",
      "list_payment_methods",
      "list_one_time_payments",
      "get_dashboard_summary",
      "list_upcoming_renewals",
    ]) {
      expect(byName.get(name)?.readOnly, name).toBe(true);
    }
    for (const name of [
      "create_subscription",
      "update_subscription",
      "archive_subscription",
      "cancel_subscription",
      "delete_subscription",
      "create_category",
      "create_payment_method",
      "create_one_time_payment",
      "update_one_time_payment",
      "delete_one_time_payment",
    ]) {
      expect(byName.get(name)?.readOnly, name).toBe(false);
    }
    expect(byName.get("delete_subscription")?.destructive).toBe(true);
    expect(byName.get("delete_one_time_payment")?.destructive).toBe(true);
  });
});

describe("openapi document", () => {
  const doc = buildOpenApiDocument("https://subscriptly.example") as {
    openapi: string;
    servers: { url: string }[];
    security: unknown;
    components: { securitySchemes: Record<string, { type: string; scheme: string }> };
    paths: Record<string, Record<string, { operationId: string; summary: string }>>;
  };

  const EXPECTED_OPERATIONS: Record<string, string[]> = {
    "/api/v1/subscriptions": ["listSubscriptions", "createSubscription"],
    "/api/v1/subscriptions/{id}": ["getSubscription", "updateSubscription", "deleteSubscription"],
    "/api/v1/subscriptions/{id}/archive": ["archiveSubscription"],
    "/api/v1/subscriptions/{id}/cancel": ["cancelSubscription"],
    "/api/v1/categories": ["listCategories", "createCategory"],
    "/api/v1/payment-methods": ["listPaymentMethods", "createPaymentMethod"],
    "/api/v1/payments": ["listOneTimePayments", "createOneTimePayment"],
    "/api/v1/payments/{id}": ["updateOneTimePayment", "deleteOneTimePayment"],
    "/api/v1/dashboard": ["getDashboardSummary"],
    "/api/v1/renewals": ["listUpcomingRenewals"],
  };

  it("is a parseable OpenAPI 3.1 document with bearer auth", () => {
    const roundTripped = JSON.parse(JSON.stringify(doc)) as typeof doc;
    expect(roundTripped.openapi).toBe("3.1.0");
    expect(roundTripped.servers[0].url).toBe("https://subscriptly.example");
    expect(roundTripped.components.securitySchemes.bearerAuth).toMatchObject({
      type: "http",
      scheme: "bearer",
    });
  });

  it("covers every REST route with unique operationIds", () => {
    expect(Object.keys(doc.paths).sort()).toEqual(Object.keys(EXPECTED_OPERATIONS).sort());
    const seen = new Set<string>();
    for (const [path, operationIds] of Object.entries(EXPECTED_OPERATIONS)) {
      const actual = Object.values(doc.paths[path]).map((op) => op.operationId);
      expect(actual.sort(), path).toEqual([...operationIds].sort());
      for (const op of Object.values(doc.paths[path])) {
        expect(op.summary.trim().length).toBeGreaterThan(0);
        expect(seen.has(op.operationId)).toBe(false);
        seen.add(op.operationId);
      }
    }
  });
});

describe("activity context merge", () => {
  it("leaves meta untouched for web-UI actions", () => {
    expect(applyActivityContext({ name: "Netflix" }, undefined)).toEqual({ name: "Netflix" });
    expect(applyActivityContext(undefined, undefined)).toBeUndefined();
  });

  it("stamps agent identity onto mutation meta", () => {
    const merged = applyActivityContext(
      { name: "Netflix" },
      { source: "mcp", tool: "create_subscription", apiKeyName: "My Claude key" },
    ) as Record<string, unknown>;
    expect(merged).toMatchObject({
      name: "Netflix",
      source: "mcp",
      tool: "create_subscription",
      apiKeyName: "My Claude key",
    });
  });

  it("creates meta from nothing for context-only entries and never carries key material", () => {
    const merged = applyActivityContext(undefined, {
      source: "api",
      tool: "createCategory",
      apiKeyName: "GPT key",
    }) as Record<string, unknown>;
    expect(merged).toEqual({ source: "api", tool: "createCategory", apiKeyName: "GPT key" });
    expect(Object.keys(merged)).not.toContain("keyHash");
    expect(JSON.stringify(merged)).not.toContain("subk_");
  });
});

describe("database-backed agent round-trip (guarded)", () => {
  it("runs the full MCP + REST flow inside the key owner's account only", async () => {
    const url = process.env.DATABASE_URL;
    if (!url) {
      expect(url).toBeUndefined();
      return;
    }
    let reachable = false;
    try {
      const { prisma } = await import("@/lib/db");
      await Promise.race([
        prisma.$queryRaw`SELECT 1`,
        new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 3000)),
      ]);
      reachable = true;
    } catch {
      reachable = false;
    }
    if (!reachable) {
      expect(reachable).toBe(false);
      return;
    }

    const { prisma } = await import("@/lib/db");
    const { createApiKey, authenticateApiKey, revokeApiKey } = await import(
      "@/lib/services/api-keys"
    );
    const { handleMcpRequest } = await import("@/lib/agent/mcp-handler");
    const agentTools = await loadTools();
    const { Client } = await import("@modelcontextprotocol/sdk/client/index.js");
    const { StreamableHTTPClientTransport } = await import(
      "@modelcontextprotocol/sdk/client/streamableHttp.js"
    );

    const suffix = Math.random().toString(36).slice(2, 10);
    const userA = `agent-test-a-${suffix}`;
    const userB = `agent-test-b-${suffix}`;

    async function mcpClient(fullKey: string | null) {
      const transport = new StreamableHTTPClientTransport(new URL("http://localhost/mcp"), {
        requestInit: {
          headers: fullKey ? { Authorization: `Bearer ${fullKey}` } : {},
        },
        fetch: (async (input: RequestInfo | URL, init?: RequestInit) =>
          handleMcpRequest(new Request(input, init))) as typeof fetch,
      });
      const client = new Client({ name: "subscriptly-test", version: "1.0.0" });
      await client.connect(transport);
      return client;
    }

    try {
      await prisma.user.createMany({
        data: [
          { id: userA, name: "Agent Test A", email: `a-${suffix}@example.test`, emailVerified: true },
          { id: userB, name: "Agent Test B", email: `b-${suffix}@example.test`, emailVerified: true },
        ],
      });
      const keyA = await createApiKey(userA, "Test Claude key");
      const keyB = await createApiKey(userB, "Test Other key");

      // Key auth: valid resolves, tampered and revoked do not.
      expect((await authenticateApiKey(keyA.fullKey))?.userId).toBe(userA);
      expect(await authenticateApiKey(`${keyA.fullKey}x`)).toBeNull();
      expect(await authenticateApiKey("subk_notakey")).toBeNull();

      // No key → the MCP endpoint refuses the handshake.
      await expect(mcpClient(null)).rejects.toThrow();

      // MCP round-trip for A.
      const clientA = await mcpClient(keyA.fullKey);
      const tools = await clientA.listTools();
      expect(tools.tools.map((t) => t.name).sort()).toEqual(
        agentTools.map((t) => t.name).sort(),
      );

      const categoryResult = await clientA.callTool({
        name: "create_category",
        arguments: { name: "Agent Test Cat", color: "#123456" },
      });
      expect(categoryResult.isError).toBeFalsy();
      const category = (
        categoryResult.structuredContent as { category: { id: string; name: string } }
      ).category;
      expect(category.name).toBe("Agent Test Cat");

      const createdResult = await clientA.callTool({
        name: "create_subscription",
        arguments: {
          name: "Agent Test Stream",
          amount: 12.99,
          currency: "USD",
          nextBillingDate: "2026-11-01",
          categoryName: "Agent Test Cat",
        },
      });
      expect(createdResult.isError).toBeFalsy();
      const created = (
        createdResult.structuredContent as {
          subscription: {
            id: string;
            name: string;
            amountMinor: number;
            category: { name: string } | null;
          };
        }
      ).subscription;
      expect(created.name).toBe("Agent Test Stream");
      expect(created.amountMinor).toBe(1299);
      expect(created.category?.name).toBe("Agent Test Cat");
      await clientA.close();

      // B's key sees none of A's data and cannot fetch A's subscription.
      const clientB = await mcpClient(keyB.fullKey);
      const listB = await clientB.callTool({ name: "list_subscriptions", arguments: {} });
      expect((listB.structuredContent as { count: number }).count).toBe(0);
      const getB = await clientB.callTool({
        name: "get_subscription",
        arguments: { id: created.id },
      });
      expect(getB.isError).toBe(true);
      await clientB.close();

      // A's own list contains it.
      const clientA2 = await mcpClient(keyA.fullKey);
      const listA = await clientA2.callTool({ name: "list_subscriptions", arguments: {} });
      expect((listA.structuredContent as { count: number }).count).toBe(1);
      await clientA2.close();

      // Activity: the MCP creation is logged with agent meta, no key material.
      const activity = await prisma.activityLog.findMany({
        where: { userId: userA, action: "subscription.created" },
      });
      expect(activity).toHaveLength(1);
      const meta = activity[0].metaJson as Record<string, unknown>;
      expect(meta).toMatchObject({
        source: "mcp",
        tool: "create_subscription",
        apiKeyName: "Test Claude key",
      });
      expect(JSON.stringify(meta)).not.toContain(keyA.fullKey);
      expect(JSON.stringify(meta)).not.toContain(keyA.record.keyHash);

      // REST round-trip: create for A (201), dashboard scoping, 401 without a key.
      const { POST: createSubRoute, GET: listSubRoute } = await import(
        "@/app/api/v1/subscriptions/route"
      );
      const restCreate = await createSubRoute(
        new Request("http://localhost/api/v1/subscriptions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${keyA.fullKey}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            name: "REST Test Stream",
            amount: "5.50",
            nextBillingDate: "2026-11-05",
          }),
        }),
      );
      expect(restCreate.status).toBe(201);
      const restBody = (await restCreate.json()) as { subscription: { name: string } };
      expect(restBody.subscription.name).toBe("REST Test Stream");

      const restListB = await listSubRoute(
        new Request("http://localhost/api/v1/subscriptions", {
          headers: { Authorization: `Bearer ${keyB.fullKey}` },
        }),
      );
      expect(((await restListB.json()) as { count: number }).count).toBe(0);

      const restNoKey = await listSubRoute(new Request("http://localhost/api/v1/subscriptions"));
      expect(restNoKey.status).toBe(401);

      const restActivity = await prisma.activityLog.findMany({
        where: { userId: userA, action: "subscription.created" },
        orderBy: { createdAt: "asc" },
      });
      expect(restActivity).toHaveLength(2);
      expect((restActivity[1].metaJson as Record<string, unknown>).source).toBe("api");

      // Revocation ends access.
      await revokeApiKey(userA, keyA.record.id);
      expect(await authenticateApiKey(keyA.fullKey)).toBeNull();
    } finally {
      await prisma.user.deleteMany({ where: { id: { in: [userA, userB] } } });
    }
  }, 60_000);
});
