import { describe, expect, it } from "vitest";
import {
  planNotifications,
  type PlanSubscription,
} from "@/lib/services/notifications";

const NOW = new Date("2026-10-20T12:00:00.000Z");
const PREFS = { renewalReminderDays: 7, trialReminderDays: 3 };

function sub(overrides: Partial<PlanSubscription> = {}): PlanSubscription {
  return {
    id: "sub-1",
    name: "Netflix",
    status: "ACTIVE",
    nextBillingDate: null,
    daysUntilNextBilling: null,
    trialEndsAt: null,
    amountMinor: 1599,
    currency: "USD",
    priceHistory: [],
    ...overrides,
  };
}

const d = (iso: string) => new Date(iso);

describe("planNotifications — renewals", () => {
  it("includes a renewal inside the reminder window", () => {
    const plans = planNotifications(
      [sub({ nextBillingDate: d("2026-10-25T00:00:00.000Z"), daysUntilNextBilling: 5 })],
      PREFS,
      NOW,
    );
    expect(plans).toHaveLength(1);
    expect(plans[0].kind).toBe("RENEWAL_REMINDER");
    expect(plans[0].dedupeKey).toBe("renewal:sub-1:2026-10-25");
  });

  it("includes a renewal exactly on the window boundary", () => {
    const plans = planNotifications(
      [sub({ nextBillingDate: d("2026-10-27T00:00:00.000Z"), daysUntilNextBilling: 7 })],
      PREFS,
      NOW,
    );
    expect(plans.map((p) => p.kind)).toContain("RENEWAL_REMINDER");
  });

  it("excludes a renewal outside the window", () => {
    const plans = planNotifications(
      [sub({ nextBillingDate: d("2026-11-20T00:00:00.000Z"), daysUntilNextBilling: 31 })],
      PREFS,
      NOW,
    );
    expect(plans).toEqual([]);
  });

  it("excludes renewals for cancelled subscriptions", () => {
    const plans = planNotifications(
      [
        sub({
          status: "CANCELLED",
          nextBillingDate: d("2026-10-22T00:00:00.000Z"),
          daysUntilNextBilling: 2,
        }),
      ],
      PREFS,
      NOW,
    );
    expect(plans).toEqual([]);
  });

  it("derives the window from nextBillingDate when days are not precomputed", () => {
    const plans = planNotifications(
      [sub({ nextBillingDate: d("2026-10-23T00:00:00.000Z"), daysUntilNextBilling: null })],
      PREFS,
      NOW,
    );
    expect(plans).toHaveLength(1);
  });
});

describe("planNotifications — trials", () => {
  it("includes a trial ending inside the trial window", () => {
    const plans = planNotifications(
      [sub({ id: "sub-trial", status: "TRIAL", trialEndsAt: d("2026-10-22T12:00:00.000Z") })],
      PREFS,
      NOW,
    );
    const trial = plans.find((p) => p.kind === "TRIAL_EXPIRING");
    expect(trial).toBeDefined();
    expect(trial?.dedupeKey).toBe("trial:sub-trial:2026-10-22");
  });

  it("excludes a trial ending outside the trial window", () => {
    const plans = planNotifications(
      [sub({ status: "TRIAL", trialEndsAt: d("2026-11-10T12:00:00.000Z") })],
      PREFS,
      NOW,
    );
    expect(plans.filter((p) => p.kind === "TRIAL_EXPIRING")).toEqual([]);
  });

  it("excludes a trial that already ended", () => {
    const plans = planNotifications(
      [sub({ status: "TRIAL", trialEndsAt: d("2026-10-10T12:00:00.000Z") })],
      PREFS,
      NOW,
    );
    expect(plans.filter((p) => p.kind === "TRIAL_EXPIRING")).toEqual([]);
  });
});

describe("planNotifications — price increases", () => {
  it("detects an increase from the previous price to the latest", () => {
    const plans = planNotifications(
      [
        sub({
          priceHistory: [
            { id: "ph-1", amountMinor: 999, effectiveAt: d("2026-01-01T00:00:00.000Z") },
            { id: "ph-2", amountMinor: 1299, effectiveAt: d("2026-09-01T00:00:00.000Z") },
          ],
        }),
      ],
      PREFS,
      NOW,
    );
    const price = plans.find((p) => p.kind === "PRICE_INCREASE");
    expect(price).toBeDefined();
    expect(price?.dedupeKey).toBe("price:sub-1:ph-2");
    expect(price?.title).toContain("30%");
  });

  it("does not flag a price decrease or an unchanged price", () => {
    const down = planNotifications(
      [
        sub({
          priceHistory: [
            { id: "ph-1", amountMinor: 1299, effectiveAt: d("2026-01-01T00:00:00.000Z") },
            { id: "ph-2", amountMinor: 999, effectiveAt: d("2026-09-01T00:00:00.000Z") },
          ],
        }),
      ],
      PREFS,
      NOW,
    );
    expect(down.filter((p) => p.kind === "PRICE_INCREASE")).toEqual([]);

    const flat = planNotifications(
      [
        sub({
          priceHistory: [
            { id: "ph-1", amountMinor: 999, effectiveAt: d("2026-01-01T00:00:00.000Z") },
            { id: "ph-2", amountMinor: 999, effectiveAt: d("2026-09-01T00:00:00.000Z") },
          ],
        }),
      ],
      PREFS,
      NOW,
    );
    expect(flat.filter((p) => p.kind === "PRICE_INCREASE")).toEqual([]);
  });

  it("compares the latest against the previous point, not the earliest", () => {
    const plans = planNotifications(
      [
        sub({
          priceHistory: [
            { id: "ph-1", amountMinor: 500, effectiveAt: d("2025-01-01T00:00:00.000Z") },
            { id: "ph-2", amountMinor: 1500, effectiveAt: d("2025-06-01T00:00:00.000Z") },
            { id: "ph-3", amountMinor: 1500, effectiveAt: d("2026-01-01T00:00:00.000Z") },
          ],
        }),
      ],
      PREFS,
      NOW,
    );
    // Latest equals previous -> no *new* increase to announce.
    expect(plans.filter((p) => p.kind === "PRICE_INCREASE")).toEqual([]);
  });
});

describe("planNotifications — idempotency", () => {
  it("produces stable dedupe keys across runs with the same inputs", () => {
    const input = [
      sub({
        nextBillingDate: d("2026-10-25T00:00:00.000Z"),
        daysUntilNextBilling: 5,
        priceHistory: [
          { id: "ph-1", amountMinor: 999, effectiveAt: d("2026-01-01T00:00:00.000Z") },
          { id: "ph-2", amountMinor: 1299, effectiveAt: d("2026-09-01T00:00:00.000Z") },
        ],
      }),
    ];
    const first = planNotifications(input, PREFS, NOW);
    const second = planNotifications(input, PREFS, NOW);
    expect(second.map((p) => p.dedupeKey)).toEqual(first.map((p) => p.dedupeKey));
    expect(new Set(first.map((p) => p.dedupeKey)).size).toBe(first.length);
  });
});
