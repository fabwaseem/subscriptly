import Link from "next/link";
import { ArrowRight, CalendarClock, Layers, PiggyBank, Tag, TrendingDown } from "@/components/icons";
import { AnimatedMoney } from "@/components/motion-primitives";
import { Badge } from "@/components/ui/badge";
import { IconTile } from "@/components/signature";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { SavingsInsight, SavingsKind } from "@/lib/services/savings";

export const KIND_META: Record<
  SavingsKind,
  { title: string; description: string; icon: typeof PiggyBank }
> = {
  HIGH_COST: {
    title: "High-cost subscriptions",
    description: "Subscriptions whose normalized monthly cost is unusually high.",
    icon: TrendingDown,
  },
  TRIAL_ENDING: {
    title: "Trials ending soon",
    description: "Trials converting to paid inside your reminder window — cancel before they charge.",
    icon: CalendarClock,
  },
  ANNUAL_BILLING: {
    title: "Annual billing opportunities",
    description:
      "Monthly subscriptions that could be cheaper on annual billing, based on the common 10x-monthly assumption.",
    icon: PiggyBank,
  },
  PRICE_INCREASE: {
    title: "Price increases",
    description: "Subscriptions whose recorded price went up.",
    icon: Tag,
  },
  DUPLICATE_CATEGORY: {
    title: "Possible overlaps",
    description: "Multiple live services in the same category — check whether they overlap.",
    icon: Layers,
  },
};

const severityBadge: Record<
  SavingsInsight["severity"],
  { variant: "destructive" | "secondary" | "outline"; label: string; className?: string }
> = {
  high: { variant: "destructive", label: "High" },
  medium: {
    variant: "secondary",
    label: "Medium",
    className: "bg-warning-soft text-warning",
  },
  low: { variant: "outline", label: "Low" },
};

/**
 * One savings insight. The `detail` text always carries the rule's
 * calculation and assumptions — it is rendered in full, never hidden.
 */
export function InsightCard({
  insight,
  subName,
}: {
  insight: SavingsInsight;
  subName: string | null;
}) {
  const sev = severityBadge[insight.severity];
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <IconTile icon={KIND_META[insight.kind].icon} size="sm" className="mt-0.5" />
          <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
            <CardTitle className="text-base leading-snug">{insight.title}</CardTitle>
            <Badge variant={sev.variant} className={cn("shrink-0", sev.className)}>
              {sev.label}
            </Badge>
          </div>
        </div>
        <CardDescription className="flex items-baseline gap-1.5">
          <span className="font-display text-xl font-semibold tracking-[-0.01em] text-foreground tabular-nums">
            <AnimatedMoney minor={insight.potentialMonthlySavingMinor} currency={insight.currency} />
          </span>
          <span className="text-xs">potential / month</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">{insight.detail}</p>
        {insight.subscriptionId ? (
          <Link
            href={`/app/subscriptions/${insight.subscriptionId}`}
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            {subName ? `View ${subName}` : "View subscription"}
            <ArrowRight className="size-3.5" />
          </Link>
        ) : (
          <Link
            href="/app/subscriptions"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            Compare subscriptions <ArrowRight className="size-3.5" />
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
