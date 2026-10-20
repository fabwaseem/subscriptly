import { describe, expect, it } from "vitest";
import { oneTimePaymentInputSchema } from "@/lib/validation";

// The service + agent layers transitively import the database client, and
// lib/env validates at import time. Provide harmless local defaults — without
// overriding a real environment — so the imports load; the database-backed
// suite at the bottom still skips when no database answers (the repo's
// established guarded style).
process.env.DATABASE_URL ??=
  "postgresql://guarded:guarded@localhost:5432/guarded?schema=public";
process.env.BETTER_AUTH_SECRET ??= "guarded-test-secret-guarded-test-secret-0123456789";

/**
 * One-time payments — pure contract tests always run (input schema, tool
 * registration, month filter). The guarded round-trip at the bottom proves
 * service CRUD + the no-FX summary, cross-user isolation, and the MCP path
 * (including the `via MCP` activity meta) when a database is available.
 */

describe("one-time payment input schema", () => {
  it("accepts a full payload and uppercases the currency", () => {
    const parsed = oneTimePaymentInputSchema.parse({
      name: "Etsy shop set-up fee",
      vendor: "Etsy",
      amount: "19.00",
      currency: "usd",
      paidAt: "2026-10-17",
      categoryId: null,
      paymentMethodId: null,
      notes: null,
    });
    expect(parsed.currency).toBe("USD");
    expect(parsed.tags).toEqual([]);
    expect(parsed.amount).toBe("19.00");
  });

  it("rejects a missing name, amount, date, or bad currency", () => {
    const base = { amount: "10", currency: "USD", paidAt: "2026-10-01" };
    expect(oneTimePaymentInputSchema.safeParse({ ...base, name: "" }).success).toBe(false);
    expect(
      oneTimePaymentInputSchema.safeParse({ name: "X", currency: "USD", paidAt: "2026-10-01", amount: "" })
        .success,
    ).toBe(false);
    expect(
      oneTimePaymentInputSchema.safeParse({ name: "X", amount: "10", currency: "USD", paidAt: "" })
        .success,
    ).toBe(false);
    expect(
      oneTimePaymentInputSchema.safeParse({ name: "X", amount: "10", currency: "US", paidAt: "2026-10-01" })
        .success,
    ).toBe(false);
  });
});

describe("one-time payment agent surface", () => {
  it("registers the four tools with safe names and the month filter contract", async () => {
    const { agentTools } = await import("@/lib/agent/tools");
    const byName = new Map(agentTools.map((t) => [t.name, t]));
    for (const name of [
      "list_one_time_payments",
      "create_one_time_payment",
      "update_one_time_payment",
      "delete_one_time_payment",
    ]) {
      expect(byName.has(name), name).toBe(true);
    }
    expect(byName.get("list_one_time_payments")?.readOnly).toBe(true);
    expect(byName.get("delete_one_time_payment")?.destructive).toBe(true);

    const { listOneTimePaymentsArgsSchema } = await import("@/lib/agent/operations");
    expect(listOneTimePaymentsArgsSchema.safeParse({ month: "2026-10" }).success).toBe(true);
    expect(listOneTimePaymentsArgsSchema.safeParse({}).success).toBe(true);
    expect(listOneTimePaymentsArgsSchema.safeParse({ month: "Oct 2026" }).success).toBe(false);
  });
});

describe("database-backed one-time payments (guarded)", () => {
  it("service CRUD, no-FX summary, cross-user isolation, and the MCP path", async () => {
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
    const svc = await import("@/lib/services/one-time-payments");
    const { createApiKey } = await import("@/lib/services/api-keys");
    const { handleMcpRequest } = await import("@/lib/agent/mcp-handler");
    const { Client } = await import("@modelcontextprotocol/sdk/client/index.js");
    const { StreamableHTTPClientTransport } = await import(
      "@modelcontextprotocol/sdk/client/streamableHttp.js"
    );

    const suffix = Math.random().toString(36).slice(2, 10);
    const userA = `otp-test-a-${suffix}`;
    const userB = `otp-test-b-${suffix}`;
    const now = new Date();
    const thisMonthIso = now.toISOString().slice(0, 10);
    const prevMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15))
      .toISOString()
      .slice(0, 10);
    const thisMonthKey = thisMonthIso.slice(0, 7);

    try {
      await prisma.user.createMany({
        data: [
          { id: userA, name: "OTP Test A", email: `a-${suffix}@example.test`, emailVerified: true },
          { id: userB, name: "OTP Test B", email: `b-${suffix}@example.test`, emailVerified: true },
        ],
      });

      // --- CRUD through the service -------------------------------------
      const etsy = await svc.createOneTimePayment(userA, {
        name: "Etsy shop set-up fee",
        vendor: "Etsy",
        amount: "19.00",
        currency: "USD",
        paidAt: thisMonthIso,
        categoryId: null,
        paymentMethodId: null,
        notes: null,
        tags: [],
      });
      expect(etsy.amountMinor).toBe(1900);
      const domain = await svc.createOneTimePayment(userA, {
        name: "Domain purchase",
        vendor: "Cloudflare Registrar",
        amount: "10.46",
        currency: "USD",
        paidAt: prevMonth,
        categoryId: null,
        paymentMethodId: null,
        notes: null,
        tags: [],
      });
      const euro = await svc.createOneTimePayment(userA, {
        name: "Euro one-off",
        vendor: null,
        amount: "5.00",
        currency: "EUR",
        paidAt: thisMonthIso,
        categoryId: null,
        paymentMethodId: null,
        notes: null,
        tags: [],
      });
      expect(euro.currency).toBe("EUR");

      const all = await svc.listOneTimePayments(userA);
      expect(all).toHaveLength(3);
      expect(all[all.length - 1].id).toBe(domain.id); // newest first by paidAt
      const filtered = await svc.listOneTimePayments(userA, { month: thisMonthKey });
      expect(filtered.map((p) => p.id).sort()).toEqual([etsy.id, euro.id].sort());

      const updated = await svc.updateOneTimePayment(userA, etsy.id, {
        name: "Etsy shop set-up fee",
        vendor: "Etsy",
        amount: "20.00",
        currency: "USD",
        paidAt: thisMonthIso,
        categoryId: null,
        paymentMethodId: null,
        notes: "corrected",
        tags: [],
      });
      expect(updated.amountMinor).toBe(2000);

      // --- Summary: base currency only, others never summed -------------
      const summary = await svc.getOneTimePaymentSummary(userA);
      expect(summary.currency).toBe("USD");
      expect(summary.thisMonthMinor).toBe(2000);
      expect(summary.allTimeMinor).toBe(2000 + 1046);
      expect(summary.otherCurrencies).toEqual([
        { currency: "EUR", thisMonthMinor: 500, allTimeMinor: 500 },
      ]);

      // --- Cross-user isolation -----------------------------------------
      expect(await svc.listOneTimePayments(userB)).toEqual([]);
      expect(await svc.getOneTimePayment(userB, etsy.id)).toBeNull();
      await expect(
        svc.updateOneTimePayment(userB, etsy.id, {
          name: "Hijack",
          vendor: null,
          amount: "1.00",
          currency: "USD",
          paidAt: thisMonthIso,
          categoryId: null,
          paymentMethodId: null,
          notes: null,
          tags: [],
        }),
      ).rejects.toThrow("One-time payment not found");
      await expect(svc.deleteOneTimePayment(userB, etsy.id)).rejects.toThrow(
        "One-time payment not found",
      );

      // --- MCP round-trip + activity tracking ---------------------------
      const { fullKey } = await createApiKey(userA, "OTP test key");
      const transport = new StreamableHTTPClientTransport(new URL("http://localhost/mcp"), {
        requestInit: { headers: { Authorization: `Bearer ${fullKey}` } },
        fetch: (async (input: RequestInfo | URL, init?: RequestInit) =>
          handleMcpRequest(new Request(input, init))) as typeof fetch,
      });
      const client = new Client({ name: "subscriptly-otp-test", version: "1.0.0" });
      await client.connect(transport);

      const created = (await client.callTool({
        name: "create_one_time_payment",
        arguments: {
          name: "MCP-made payment",
          amount: "3.25",
          currency: "USD",
          paidAt: thisMonthIso,
        },
      })) as { structuredContent?: { payment?: { id: string } } };
      const mcpPaymentId = created.structuredContent?.payment?.id;
      expect(mcpPaymentId).toBeTruthy();

      const listed = (await client.callTool({
        name: "list_one_time_payments",
        arguments: {},
      })) as { structuredContent?: { payments?: { id: string }[] } };
      expect(listed.structuredContent?.payments?.some((p) => p.id === mcpPaymentId)).toBe(true);

      const activity = await prisma.activityLog.findFirst({
        where: { userId: userA, action: "payment.created", entityId: mcpPaymentId },
      });
      expect(activity?.entityType).toBe("one-time-payment");
      const meta = activity?.metaJson as Record<string, unknown> | null;
      expect(meta?.source).toBe("mcp");
      expect(meta?.tool).toBe("create_one_time_payment");
      expect(meta?.apiKeyName).toBe("OTP test key");

      await client.close();
    } finally {
      await prisma.user.deleteMany({ where: { id: { in: [userA, userB] } } });
    }
  });
});
