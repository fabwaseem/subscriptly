import { describe, expect, it, vi } from "vitest";

/**
 * FX conversion — pure math plus the cache/fetch/fallback contract.
 * The database module is mocked (the repo's established pattern): the
 * loader takes injectable deps, so the cache is an in-memory fake here and
 * the real Prisma raw queries are exercised live, not in this suite.
 */
vi.mock("@/lib/db", () => ({
  prisma: {
    $queryRaw: vi.fn(),
    $executeRaw: vi.fn(),
  },
}));

import { convertMinor, loadFxRates } from "@/lib/services/fx";

const HOUR = 60 * 60 * 1000;

function fakeStore(
  initial: { toCurrency: string; rate: number; fetchedAt: Date }[] = [],
) {
  let rows = [...initial];
  return {
    readCache: vi.fn(async () => [...rows]),
    writeCache: vi.fn(async (_base: string, rates: Record<string, number>, fetchedAt: Date) => {
      rows = Object.entries(rates).map(([toCurrency, rate]) => ({ toCurrency, rate, fetchedAt }));
    }),
    get rows() {
      return rows;
    },
  };
}

function fakeFetchOk(rates: Record<string, number>, result = "success") {
  return vi.fn(async (_url: string, _opts?: unknown) => ({
    ok: true,
    status: 200,
    json: async () => ({ result, rates }),
  })) as unknown as typeof fetch;
}

describe("convertMinor", () => {
  it("returns the amount unchanged for the same currency", () => {
    expect(convertMinor(12345, "USD", "usd", 999)).toBe(12345);
  });

  it("converts PKR amounts to USD at the fetched rate", () => {
    // ChatGPT Go: Rs 1,400 -> $5.06; Canva: Rs 1,600 -> $5.78.
    expect(convertMinor(140000, "PKR", "USD", 276.94)).toBe(506);
    expect(convertMinor(160000, "PKR", "USD", 276.94)).toBe(578);
  });

  it("converts USD to PKR through the PKR-base table rate", () => {
    expect(convertMinor(900, "USD", "PKR", 0.00361)).toBe(249307);
  });

  it("respects zero-exponent currencies (JPY) and three-exponent ones (BHD)", () => {
    expect(convertMinor(10000, "JPY", "USD", 150)).toBe(6667);
    expect(convertMinor(1000, "BHD", "USD", 0.376)).toBe(266);
  });

  it("throws on a missing or non-positive rate instead of mislabelling money", () => {
    expect(() => convertMinor(1000, "PKR", "USD", 0)).toThrow();
    expect(() => convertMinor(1000, "PKR", "USD", Number.NaN)).toThrow();
  });
});

describe("loadFxRates", () => {
  it("returns a fresh cache without calling the provider", async () => {
    const store = fakeStore([{ toCurrency: "PKR", rate: 276.94, fetchedAt: new Date(Date.now() - HOUR) }]);
    const fetchImpl = fakeFetchOk({ PKR: 1 });
    const result = await loadFxRates("USD", { fetchImpl, ...store });
    expect(result?.rates.PKR).toBe(276.94);
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(store.writeCache).not.toHaveBeenCalled();
  });

  it("refetches a stale cache, persists the new table, and uses it", async () => {
    const store = fakeStore([{ toCurrency: "PKR", rate: 250, fetchedAt: new Date(Date.now() - 25 * HOUR) }]);
    const fetchImpl = fakeFetchOk({ pkr: 276.94, eur: 0.86 });
    const result = await loadFxRates("usd", { fetchImpl, ...store });
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://open.er-api.com/v6/latest/USD",
      expect.objectContaining({ signal: expect.anything() }),
    );
    expect(result?.rates.PKR).toBe(276.94);
    expect(result?.rates.EUR).toBe(0.86);
    expect(store.writeCache).toHaveBeenCalledTimes(1);
    expect(store.rows.find((r) => r.toCurrency === "PKR")?.rate).toBe(276.94);
  });

  it("falls back to a stale cache when the provider is down", async () => {
    const store = fakeStore([{ toCurrency: "PKR", rate: 250, fetchedAt: new Date(Date.now() - 30 * HOUR) }]);
    const fetchImpl = vi.fn(async () => {
      throw new Error("network down");
    }) as unknown as typeof fetch;
    const result = await loadFxRates("USD", { fetchImpl, ...store });
    expect(result?.rates.PKR).toBe(250);
    expect(store.writeCache).not.toHaveBeenCalled();
  });

  it("returns null when the provider is down and no cache exists", async () => {
    const store = fakeStore([]);
    const fetchImpl = vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) })) as unknown as typeof fetch;
    await expect(loadFxRates("USD", { fetchImpl, ...store })).resolves.toBeNull();
  });

  it("returns null on a malformed payload with no cache", async () => {
    const store = fakeStore([]);
    const result = await loadFxRates("USD", { fetchImpl: fakeFetchOk({}, "error"), ...store });
    expect(result).toBeNull();
  });

  it("still returns the live table when the cache write fails", async () => {
    const store = fakeStore([]);
    store.writeCache = vi.fn(async () => {
      throw new Error("db down");
    });
    const result = await loadFxRates("USD", { fetchImpl: fakeFetchOk({ PKR: 276.94 }), ...store });
    expect(result?.rates.PKR).toBe(276.94);
  });

  it("treats a cache-read failure as an empty cache and fetches", async () => {
    const store = fakeStore([]);
    store.readCache = vi.fn(async () => {
      throw new Error("db down");
    });
    const result = await loadFxRates("USD", { fetchImpl: fakeFetchOk({ PKR: 276.94 }), ...store });
    expect(result?.rates.PKR).toBe(276.94);
  });
});
