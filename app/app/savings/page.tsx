import Link from "next/link";
import { CheckCircle, PiggyBank } from "@/components/icons";
import { AnimatedCount, AnimatedMoney, Float } from "@/components/motion-primitives";
import { PageHeader } from "@/components/page-header";
import { IconTile } from "@/components/signature";
import { InsightCard, KIND_META } from "@/components/savings/insight-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { getPreferences } from "@/lib/services/preferences";
import { analyzeSavings, type PricePoint, type SavingsKind } from "@/lib/services/savings";
import { listSubscriptions } from "@/lib/services/subscriptions";

export const metadata = { title: "Savings assistant" };

/** Display order for insight groups (highest-impact rules first). */
const KIND_ORDER: SavingsKind[] = [
  "HIGH_COST",
  "TRIAL_ENDING",
  "PRICE_INCREASE",
  "DUPLICATE_CATEGORY",
  "ANNUAL_BILLING",
];

export default async function SavingsPage() {
  const user = await requireUser();
  const now = new Date();

  const [subs, prefs, priceHistoryRows] = await Promise.all([
    listSubscriptions(user.id, { includeArchived: false }, now),
    getPreferences(user.id),
    prisma.priceHistory.findMany({
      where: { userId: user.id },
      orderBy: { effectiveAt: "asc" },
      select: { subscriptionId: true, amountMinor: true, effectiveAt: true },
    }),
  ]);

  const priceHistoryBySub = new Map<string, PricePoint[]>();
  for (const row of priceHistoryRows) {
    const list = priceHistoryBySub.get(row.subscriptionId) ?? [];
    list.push({ amountMinor: row.amountMinor, effectiveAt: row.effectiveAt });
    priceHistoryBySub.set(row.subscriptionId, list);
  }

  // Trial window matches the dashboard (reminder days + buffer) so the two
  // surfaces never disagree about a trial "ending soon".
  const insights = analyzeSavings(subs, priceHistoryBySub, now, prefs.trialReminderDays + 4);

  // Potential savings are summed per currency only — never across currencies.
  const totalsByCurrency = new Map<string, number>();
  for (const insight of insights) {
    totalsByCurrency.set(
      insight.currency,
      (totalsByCurrency.get(insight.currency) ?? 0) + insight.potentialMonthlySavingMinor,
    );
  }
  // Headline order: preferred currency first, then the rest alphabetically.
  const totals = [...totalsByCurrency.entries()].sort((a, b) =>
    a[0] === prefs.currency ? -1 : b[0] === prefs.currency ? 1 : a[0].localeCompare(b[0]),
  );

  const grouped = KIND_ORDER.map((kind) => ({
    kind,
    meta: KIND_META[kind],
    items: insights.filter((i) => i.kind === kind),
  })).filter((g) => g.items.length > 0);

  const subNameById = new Map(subs.map((s) => [s.id, s.name]));

  const liveCount = subs.filter(
    (s) => !s.archivedAt && (s.status === "ACTIVE" || s.status === "TRIAL"),
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={PiggyBank}
        title="Savings assistant"
        description={`A rules-based review of your ${liveCount} live subscription${liveCount === 1 ? "" : "s"}. Every suggestion shows its calculation and assumptions — it looks at price and billing patterns only, never at how much you use a service.`}
      />

      {insights.length === 0 ? (
        <Card>
          <CardContent className="py-14 text-center">
            <Float className="mx-auto mb-4 w-fit" amplitude={4} duration={5}>
              <span className="flex size-16 items-center justify-center rounded-2xl bg-primary/10">
                {liveCount === 0 ? (
                  <PiggyBank className="size-8 text-muted-foreground" />
                ) : (
                  <CheckCircle className="size-8 text-primary" />
                )}
              </span>
            </Float>
            <p className="font-display text-lg font-semibold">
              {liveCount === 0 ? "No subscriptions to analyze yet" : "No savings opportunities found"}
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              {liveCount === 0
                ? "Add a subscription and the assistant will watch for high costs, ending trials, price increases and overlaps."
                : "Nothing triggered a rule right now: no unusually high costs, no trials ending soon, no recorded price increases, no same-category overlaps, and no monthly plans flagged for annual billing."}
            </p>
            {liveCount === 0 && (
              <Button asChild className="mt-5">
                <Link href="/app/subscriptions?new=1">Add a subscription</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-primary/25 bg-primary/[0.05]">
              <CardContent className="pt-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="pt-1.5 text-xs font-medium text-muted-foreground">Potential monthly saving</p>
                  <IconTile icon={PiggyBank} size="sm" />
                </div>
                {totals.map(([currencyCode, total]) => (
                  <p
                    key={currencyCode}
                    className="mt-1 font-display text-[32px] leading-none font-semibold tracking-[-0.02em] tabular-nums"
                  >
                    <AnimatedMoney minor={total} currency={currencyCode} />
                    <span className="text-sm font-normal text-muted-foreground">
                      {" "}
                      /mo{totals.length > 1 ? ` in ${currencyCode}` : ""}
                    </span>
                  </p>
                ))}
                <p className="mt-2 text-xs text-muted-foreground">
                  Across <AnimatedCount value={insights.length} /> insight
                  {insights.length === 1 ? "" : "s"}
                  {totals.length > 1 ? " — totals are per currency and never combined" : ""}. Acting on
                  one insight can change others (e.g. cancelling removes its annual-billing tip).
                </p>
              </CardContent>
            </Card>
            {grouped.map(({ kind, meta, items }) => (
              <Card key={kind}>
                <CardContent className="pt-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="pt-1.5 text-xs font-medium text-muted-foreground">{meta.title}</p>
                    <IconTile icon={meta.icon} size="sm" />
                  </div>
                  <p className="mt-1 font-display text-[32px] leading-none font-semibold tracking-[-0.02em] tabular-nums">
                    <AnimatedCount value={items.length} />
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {[...new Set(items.map((i) => i.currency))]
                      .map(
                        (c) =>
                          `${formatMoney(
                            items
                              .filter((i) => i.currency === c)
                              .reduce((s, i) => s + i.potentialMonthlySavingMinor, 0),
                            c,
                          )}/mo potential`,
                      )
                      .join(" · ")}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          {grouped.map(({ kind, meta, items }) => (
            <section key={kind} aria-label={meta.title} className="space-y-3">
              <div>
                <h2 className="flex items-center gap-3 font-display text-xl font-semibold tracking-[-0.01em]">
                  <IconTile icon={meta.icon} size="sm" />
                  {meta.title}
                  <span className="text-sm font-normal text-muted-foreground">
                    {items.length} insight{items.length === 1 ? "" : "s"}
                  </span>
                </h2>
                <p className="mt-0.5 text-sm text-muted-foreground">{meta.description}</p>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {items.map((insight) => (
                  <InsightCard
                    key={insight.id}
                    insight={insight}
                    subName={
                      insight.subscriptionId ? (subNameById.get(insight.subscriptionId) ?? null) : null
                    }
                  />
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
