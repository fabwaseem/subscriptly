import { formatMoney } from "../money";
import type { SubscriptionView } from "./subscriptions";

/**
 * Rules-based savings assistant. Pure function over subscription views so it
 * is fully unit-testable. Every insight states its calculation/assumptions —
 * nothing here claims to know how much the user actually uses a service.
 */

export type SavingsKind =
  | "HIGH_COST"
  | "TRIAL_ENDING"
  | "DUPLICATE_CATEGORY"
  | "ANNUAL_BILLING"
  | "PRICE_INCREASE";

export interface SavingsInsight {
  id: string;
  kind: SavingsKind;
  subscriptionId?: string;
  title: string;
  detail: string;
  /** Estimated saving per month if acted on, in `currency` minor units. */
  potentialMonthlySavingMinor: number;
  currency: string;
  severity: "high" | "medium" | "low";
}

export interface PricePoint {
  amountMinor: number;
  effectiveAt: Date;
}

const HIGH_COST_THRESHOLD_MINOR = 5000; // e.g. $50.00/mo equivalent
const VERY_HIGH_COST_MINOR = 10000;

export function analyzeSavings(
  subs: SubscriptionView[],
  priceHistoryBySub: Map<string, PricePoint[]>,
  now: Date = new Date(),
  trialWindowDays = 7,
): SavingsInsight[] {
  const insights: SavingsInsight[] = [];
  const live = subs.filter((s) => !s.archivedAt && (s.status === "ACTIVE" || s.status === "TRIAL"));

  for (const sub of live) {
    // Rule 1 — unusually high recurring cost.
    if (sub.monthlyMinor >= HIGH_COST_THRESHOLD_MINOR) {
      insights.push({
        id: `high-cost:${sub.id}`,
        kind: "HIGH_COST",
        subscriptionId: sub.id,
        title: `${sub.name} costs ${formatMoney(sub.monthlyMinor, sub.currency)}/mo`,
        detail:
          `Normalized cost is ${formatMoney(sub.monthlyMinor, sub.currency)} per month ` +
          `(${formatMoney(sub.yearlyMinor, sub.currency)} per year) from a charge of ` +
          `${formatMoney(sub.amountMinor, sub.currency)}. Cancelling saves the full amount; ` +
          `this rule only looks at price, not how much you use it.`,
        potentialMonthlySavingMinor: sub.monthlyMinor,
        currency: sub.currency,
        severity: sub.monthlyMinor >= VERY_HIGH_COST_MINOR ? "high" : "medium",
      });
    }

    // Rule 2 — trial ending inside the window.
    if (sub.status === "TRIAL" && sub.trialEndsAt) {
      const daysLeft = Math.ceil((sub.trialEndsAt.getTime() - now.getTime()) / 86_400_000);
      if (daysLeft >= 0 && daysLeft <= trialWindowDays) {
        insights.push({
          id: `trial:${sub.id}`,
          kind: "TRIAL_ENDING",
          subscriptionId: sub.id,
          title: `${sub.name} trial ends in ${daysLeft === 0 ? "less than a day" : `${daysLeft} day${daysLeft === 1 ? "" : "s"}`}`,
          detail:
            `After the trial it converts to ${formatMoney(sub.amountMinor, sub.currency)} per billing period ` +
            `unless cancelled before ${sub.trialEndsAt.toISOString().slice(0, 10)}.`,
          potentialMonthlySavingMinor: sub.monthlyMinor,
          currency: sub.currency,
          severity: daysLeft <= 2 ? "high" : "medium",
        });
      }
    }

    // Rule 3 — annual billing estimate for monthly subscriptions.
    // Assumption (shown to the user): provider offers annual billing at
    // 10x the monthly price ("two months free"), a common SaaS pattern.
    if (sub.intervalUnit === "MONTH" && sub.intervalCount === 1 && sub.status === "ACTIVE") {
      const yearlySaving = sub.amountMinor * 2;
      insights.push({
        id: `annual:${sub.id}`,
        kind: "ANNUAL_BILLING",
        subscriptionId: sub.id,
        title: `Possible annual-billing saving on ${sub.name}`,
        detail:
          `Assumption: ${sub.name} offers annual billing at 10x the monthly price (two months free), ` +
          `which would save ${formatMoney(yearlySaving, sub.currency)} per year. ` +
          `Check the provider's pricing page to confirm — Subscriptly does not have their annual price.`,
        potentialMonthlySavingMinor: Math.round(yearlySaving / 12),
        currency: sub.currency,
        severity: "low",
      });
    }

    // Rule 4 — recorded price increase.
    const history = [...(priceHistoryBySub.get(sub.id) ?? [])].sort(
      (a, b) => a.effectiveAt.getTime() - b.effectiveAt.getTime(),
    );
    if (history.length >= 2) {
      const first = history[0];
      const latest = history[history.length - 1];
      if (latest.amountMinor > first.amountMinor) {
        const increase = latest.amountMinor - first.amountMinor;
        const pct = Math.round((increase / first.amountMinor) * 100);
        insights.push({
          id: `price-increase:${sub.id}`,
          kind: "PRICE_INCREASE",
          subscriptionId: sub.id,
          title: `${sub.name} price increased ${pct}%`,
          detail:
            `Recorded price rose from ${formatMoney(first.amountMinor, sub.currency)} ` +
            `(${first.effectiveAt.toISOString().slice(0, 10)}) to ${formatMoney(latest.amountMinor, sub.currency)}. ` +
            `The increase alone costs ${formatMoney(increase, sub.currency)} per billing period.`,
          potentialMonthlySavingMinor: Math.round(
            (increase / Math.max(1, sub.amountMinor)) * sub.monthlyMinor,
          ),
          currency: sub.currency,
          severity: pct >= 20 ? "high" : "medium",
        });
      }
    }
  }

  // Rule 5 — multiple live services in one category (possible overlap).
  const byCategory = new Map<string, SubscriptionView[]>();
  for (const sub of live) {
    if (!sub.categoryId || !sub.category) continue;
    const list = byCategory.get(sub.categoryId) ?? [];
    list.push(sub);
    byCategory.set(sub.categoryId, list);
  }
  for (const [categoryId, group] of byCategory) {
    if (group.length < 2) continue;
    // Only compare within one currency to avoid meaningless sums.
    const byCurrency = new Map<string, SubscriptionView[]>();
    for (const sub of group) {
      const list = byCurrency.get(sub.currency) ?? [];
      list.push(sub);
      byCurrency.set(sub.currency, list);
    }
    for (const [currency, sameCurrency] of byCurrency) {
      if (sameCurrency.length < 2) continue;
      const total = sameCurrency.reduce((sum, s) => sum + s.monthlyMinor, 0);
      const cheapest = Math.min(...sameCurrency.map((s) => s.monthlyMinor));
      insights.push({
        id: `dup:${categoryId}:${currency}`,
        kind: "DUPLICATE_CATEGORY",
        title: `${sameCurrency.length} services in ${group[0].category?.name ?? "one category"}`,
        detail:
          `${sameCurrency.map((s) => s.name).join(", ")} together cost ${formatMoney(total, currency)}/mo. ` +
          `If any overlap, cancelling the cheapest (${formatMoney(cheapest, currency)}/mo) is the minimum saving. ` +
          `Based only on shared category — check feature overlap before cancelling.`,
        potentialMonthlySavingMinor: cheapest,
        currency,
        severity: "medium",
      });
    }
  }

  const severityRank = { high: 0, medium: 1, low: 2 } as const;
  return insights.sort(
    (a, b) =>
      severityRank[a.severity] - severityRank[b.severity] ||
      b.potentialMonthlySavingMinor - a.potentialMonthlySavingMinor,
  );
}
