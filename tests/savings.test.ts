import { describe, expect, it } from "vitest";
import { analyzeSavings, type PricePoint } from "@/lib/services/savings";
import type { SubscriptionView } from "@/lib/services/subscriptions";

const NOW = new Date("2026-10-20T12:00:00.000Z");

/** Build a minimal SubscriptionView-shaped object for the pure analyzer. */
function makeSub(overrides: Record<string, unknown> = {}): SubscriptionView {
  const base = {
    id: "sub-1",
    userId: "user-1",
    name: "Example",
    provider: null,
    website: null,
    description: null,
    amountMinor: 999,
    currency: "USD",
    intervalCount: 1,
    intervalUnit: "MONTH",
    billingAnchor: new Date("2026-10-01T00:00:00.000Z"),
    startDate: new Date("2026-01-01T00:00:00.000Z"),
    trialEndsAt: null,
    status: "ACTIVE",
    notes: null,
    tags: [],
    archivedAt: null,
    categoryId: null,
    category: null,
    paymentMethodId: null,
    paymentMethod: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    nextBillingDate: new Date("2026-11-01T00:00:00.000Z"),
    daysUntilNextBilling: 12,
    monthlyMinor: 999,
    yearlyMinor: 11988,
  };
  return { ...base, ...overrides } as unknown as SubscriptionView;
}

const noHistory = new Map<string, PricePoint[]>();

describe("analyzeSavings — high cost", () => {
  it("flags a subscription at or above $50/mo normalized cost", () => {
    const insights = analyzeSavings(
      [makeSub({ monthlyMinor: 6000, yearlyMinor: 72000, amountMinor: 6000 })],
      noHistory,
      NOW,
    );
    const high = insights.find((i) => i.kind === "HIGH_COST");
    expect(high).toBeDefined();
    expect(high?.potentialMonthlySavingMinor).toBe(6000);
    expect(high?.severity).toBe("medium");
  });

  it("marks >= $100/mo as high severity", () => {
    const insights = analyzeSavings(
      [makeSub({ monthlyMinor: 12000, yearlyMinor: 144000, amountMinor: 12000 })],
      noHistory,
      NOW,
    );
    expect(insights.find((i) => i.kind === "HIGH_COST")?.severity).toBe("high");
  });

  it("does not flag a cheap subscription for high cost", () => {
    const insights = analyzeSavings([makeSub()], noHistory, NOW);
    expect(insights.find((i) => i.kind === "HIGH_COST")).toBeUndefined();
  });

  it("ignores cancelled and archived subscriptions", () => {
    const cancelled = analyzeSavings(
      [makeSub({ status: "CANCELLED", monthlyMinor: 12000 })],
      noHistory,
      NOW,
    );
    expect(cancelled).toEqual([]);
    const archived = analyzeSavings(
      [makeSub({ archivedAt: new Date(), monthlyMinor: 12000 })],
      noHistory,
      NOW,
    );
    expect(archived).toEqual([]);
  });
});

describe("analyzeSavings — duplicate category", () => {
  const category = { id: "cat-1", name: "Streaming" } as unknown as SubscriptionView["category"];

  it("suggests the cheapest subscription in the category as the minimum saving", () => {
    const subs = [
      makeSub({ id: "a", name: "Stream A", categoryId: "cat-1", category, monthlyMinor: 1500, amountMinor: 1500, intervalUnit: "YEAR", yearlyMinor: 18000 }),
      makeSub({ id: "b", name: "Stream B", categoryId: "cat-1", category, monthlyMinor: 900, amountMinor: 900, intervalUnit: "YEAR", yearlyMinor: 10800 }),
      makeSub({ id: "c", name: "Stream C", categoryId: "cat-1", category, monthlyMinor: 2000, amountMinor: 2000, intervalUnit: "YEAR", yearlyMinor: 24000 }),
    ];
    const insights = analyzeSavings(subs, noHistory, NOW);
    const dup = insights.find((i) => i.kind === "DUPLICATE_CATEGORY");
    expect(dup).toBeDefined();
    // Cheapest of 1500 / 900 / 2000 is 900.
    expect(dup?.potentialMonthlySavingMinor).toBe(900);
    expect(dup?.title).toContain("Streaming");
  });

  it("does not compare across currencies inside one category", () => {
    const subs = [
      makeSub({ id: "a", categoryId: "cat-1", category, currency: "USD", intervalUnit: "YEAR" }),
      makeSub({ id: "b", categoryId: "cat-1", category, currency: "EUR", intervalUnit: "YEAR" }),
    ];
    const insights = analyzeSavings(subs, noHistory, NOW);
    expect(insights.find((i) => i.kind === "DUPLICATE_CATEGORY")).toBeUndefined();
  });

  it("does not fire for a single subscription in a category", () => {
    const insights = analyzeSavings(
      [makeSub({ categoryId: "cat-1", category, intervalUnit: "YEAR" })],
      noHistory,
      NOW,
    );
    expect(insights.find((i) => i.kind === "DUPLICATE_CATEGORY")).toBeUndefined();
  });
});

describe("analyzeSavings — annual billing assumption", () => {
  it("estimates two months free: monthly saving = amount * 2 / 12, rounded", () => {
    const insights = analyzeSavings(
      [makeSub({ amountMinor: 1500, monthlyMinor: 1500, intervalUnit: "MONTH", intervalCount: 1 })],
      noHistory,
      NOW,
    );
    const annual = insights.find((i) => i.kind === "ANNUAL_BILLING");
    expect(annual).toBeDefined();
    // Yearly saving 1500 * 2 = 3000; monthly = round(3000 / 12) = 250.
    expect(annual?.potentialMonthlySavingMinor).toBe(250);
    expect(annual?.detail).toContain("10x");
  });

  it("does not suggest annual billing for yearly or trial subscriptions", () => {
    const yearly = analyzeSavings([makeSub({ intervalUnit: "YEAR" })], noHistory, NOW);
    expect(yearly.find((i) => i.kind === "ANNUAL_BILLING")).toBeUndefined();
    const trial = analyzeSavings([makeSub({ status: "TRIAL" })], noHistory, NOW);
    expect(trial.find((i) => i.kind === "ANNUAL_BILLING")).toBeUndefined();
  });
});

describe("analyzeSavings — price increase", () => {
  it("computes the percentage from the first recorded price to the latest", () => {
    const history = new Map<string, PricePoint[]>([
      [
        "sub-1",
        [
          { amountMinor: 1000, effectiveAt: new Date("2026-01-01T00:00:00.000Z") },
          { amountMinor: 1250, effectiveAt: new Date("2026-06-01T00:00:00.000Z") },
        ],
      ],
    ]);
    const insights = analyzeSavings([makeSub({ amountMinor: 1250, intervalUnit: "YEAR" })], history, NOW);
    const increase = insights.find((i) => i.kind === "PRICE_INCREASE");
    expect(increase).toBeDefined();
    expect(increase?.title).toContain("25%");
    // potential = round((250 / 1250) * monthlyMinor 999) = round(199.8) = 200
    expect(increase?.potentialMonthlySavingMinor).toBe(200);
  });

  it("marks an increase of 20%+ as high severity and ignores decreases", () => {
    const up = new Map<string, PricePoint[]>([
      [
        "sub-1",
        [
          { amountMinor: 1000, effectiveAt: new Date("2026-01-01T00:00:00.000Z") },
          { amountMinor: 1500, effectiveAt: new Date("2026-06-01T00:00:00.000Z") },
        ],
      ],
    ]);
    expect(
      analyzeSavings([makeSub({ intervalUnit: "YEAR" })], up, NOW).find(
        (i) => i.kind === "PRICE_INCREASE",
      )?.severity,
    ).toBe("high");

    const down = new Map<string, PricePoint[]>([
      [
        "sub-1",
        [
          { amountMinor: 1500, effectiveAt: new Date("2026-01-01T00:00:00.000Z") },
          { amountMinor: 1000, effectiveAt: new Date("2026-06-01T00:00:00.000Z") },
        ],
      ],
    ]);
    expect(
      analyzeSavings([makeSub({ intervalUnit: "YEAR" })], down, NOW).find(
        (i) => i.kind === "PRICE_INCREASE",
      ),
    ).toBeUndefined();
  });
});

describe("analyzeSavings — trials", () => {
  it("flags a trial ending inside the window", () => {
    const insights = analyzeSavings(
      [makeSub({ status: "TRIAL", trialEndsAt: new Date("2026-10-23T12:00:00.000Z") })],
      noHistory,
      NOW,
      7,
    );
    expect(insights.find((i) => i.kind === "TRIAL_ENDING")).toBeDefined();
  });
});
