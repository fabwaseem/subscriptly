import { Prisma } from "../generated/prisma/client";
import { prisma } from "../db";
import { minorExponent } from "../money";

/**
 * Currency conversion for the stats pages (dashboard + analytics).
 *
 * The dashboard used to total only the user's preferred currency and note
 * that other currencies were "tracked separately and never mixed" — because
 * no FX rates were available. Rates now come from open.er-api.com, which is
 * free with no API key: one call per base currency returns the whole table.
 * Fetched tables are cached in the exchange_rates table for 24h so the
 * provider is hit at most once a day per base currency, and a stale cached
 * table is reused when the provider is unreachable — stats never break on
 * an FX outage. When no rate is available at all, callers fall back to the
 * exact old behavior (preferred-currency-only totals + the note).
 *
 * The store is accessed with $queryRaw/$executeRaw rather than a generated
 * client model: the tracked generated client cannot be regenerated in
 * sandboxes without network access to Prisma's engine downloads, while raw
 * queries work identically in every environment. The table itself is still
 * declared in schema.prisma and created by the migration.
 */

const FX_API_BASE = "https://open.er-api.com/v6/latest";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export interface FxRates {
  /** rates[X] = units of X per 1 unit of the base (target) currency. */
  rates: Record<string, number>;
  fetchedAt: Date;
}

interface CachedRateRow {
  toCurrency: string;
  rate: number;
  fetchedAt: Date;
}

export interface FxDeps {
  fetchImpl?: typeof fetch;
  readCache?: (base: string) => Promise<CachedRateRow[]>;
  writeCache?: (base: string, rates: Record<string, number>, fetchedAt: Date) => Promise<void>;
}

async function defaultReadCache(base: string): Promise<CachedRateRow[]> {
  return prisma.$queryRaw<CachedRateRow[]>(Prisma.sql`
    SELECT "toCurrency", "rate", "fetchedAt" FROM "exchange_rates"
    WHERE "fromCurrency" = ${base}
  `);
}

async function defaultWriteCache(
  base: string,
  rates: Record<string, number>,
  fetchedAt: Date,
): Promise<void> {
  const entries = Object.entries(rates);
  if (entries.length === 0) return;
  const values = Prisma.join(
    entries.map(
      ([toCurrency, rate]) =>
        Prisma.sql`(${crypto.randomUUID()}, ${base}, ${toCurrency}, ${rate}, ${fetchedAt})`,
    ),
  );
  await prisma.$executeRaw(Prisma.sql`
    INSERT INTO "exchange_rates" ("id", "fromCurrency", "toCurrency", "rate", "fetchedAt")
    VALUES ${values}
    ON CONFLICT ("fromCurrency", "toCurrency")
    DO UPDATE SET "rate" = EXCLUDED."rate", "fetchedAt" = EXCLUDED."fetchedAt"
  `);
}

const defaultDeps: Required<FxDeps> = {
  fetchImpl: fetch,
  readCache: defaultReadCache,
  writeCache: defaultWriteCache,
};

/**
 * Convert an integer minor-unit amount from one currency to another.
 * `toToFromRate` is the cached table entry for the target currency: 1 unit
 * of `to` = `toToFromRate` units of `from` (e.g. for PKR -> USD with the
 * USD table, 276.94). Conversion goes through major units and both
 * currencies' minor exponents, and rounds half-up to the target's minor
 * unit — so per-subscription conversions sum the way the pages display them.
 */
export function convertMinor(minor: number, from: string, to: string, toToFromRate: number): number {
  if (from.toUpperCase() === to.toUpperCase()) return minor;
  if (!Number.isFinite(toToFromRate) || toToFromRate <= 0) {
    throw new Error(`Invalid FX rate for ${from} -> ${to}: ${toToFromRate}`);
  }
  const major = minor / 10 ** minorExponent(from);
  const convertedMajor = major / toToFromRate;
  return Math.round(convertedMajor * 10 ** minorExponent(to));
}

/**
 * Load the rate table for converting INTO `to` (base = `to`). Returns null
 * only when neither a fresh cache, a live fetch, nor a stale cache can
 * provide a table — callers then fall back to preferred-currency-only stats.
 */
export async function loadFxRates(to: string, deps: FxDeps = {}): Promise<FxRates | null> {
  const { fetchImpl, readCache, writeCache } = { ...defaultDeps, ...deps };
  const base = to.toUpperCase();

  let cached: CachedRateRow[] = [];
  try {
    cached = await readCache(base);
  } catch {
    cached = [];
  }
  const latest =
    cached.length > 0 ? cached.reduce((max, row) => (row.fetchedAt > max ? row.fetchedAt : max), cached[0].fetchedAt) : null;
  if (latest && Date.now() - latest.getTime() < CACHE_TTL_MS) {
    return {
      rates: Object.fromEntries(cached.map((row) => [row.toCurrency, row.rate])),
      fetchedAt: latest,
    };
  }

  try {
    const res = await fetchImpl(`${FX_API_BASE}/${base}`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`FX fetch failed: ${res.status}`);
    const json = (await res.json()) as { result?: string; rates?: Record<string, number> };
    if (json.result !== "success" || typeof json.rates !== "object" || json.rates === null) {
      throw new Error("FX payload missing rates");
    }
    const rates: Record<string, number> = {};
    for (const [symbol, rate] of Object.entries(json.rates)) {
      if (Number.isFinite(rate) && rate > 0) rates[symbol.toUpperCase()] = rate;
    }
    if (Object.keys(rates).length === 0) throw new Error("FX payload has no usable rates");
    const fetchedAt = new Date();
    try {
      await writeCache(base, rates, fetchedAt);
    } catch {
      // A failed cache write must not fail the page — the live table is used.
    }
    return { rates, fetchedAt };
  } catch (error) {
    // Provider unreachable: reuse a stale table if one exists, else give up.
    if (cached.length > 0 && latest) {
      console.warn(`FX rates for ${base} unavailable, using stale cache from ${latest.toISOString()}:`, error);
      return {
        rates: Object.fromEntries(cached.map((row) => [row.toCurrency, row.rate])),
        fetchedAt: latest,
      };
    }
    console.warn(`FX rates for ${base} unavailable and no cache exists:`, error);
    return null;
  }
}
