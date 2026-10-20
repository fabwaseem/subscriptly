import { notFound } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { ArrowLeft, CalendarClock, ExternalLink, Pencil, Receipt, TrendingUp } from "@/components/icons";
import { ProviderChip } from "@/components/provider-chip";
import { SubscriptionDetailActions } from "@/components/subscription-detail-actions";
import { CardHeading, IconTile } from "@/components/signature";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { describeInterval } from "@/lib/billing-adapter";
import { formatMoney, minorToDecimalString } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { listCategories } from "@/lib/services/categories";
import { listPaymentMethods } from "@/lib/services/payment-methods";
import {
  getSubscription,
  listCharges,
  listPriceHistory,
} from "@/lib/services/subscriptions";
import type { SubscriptionInput } from "@/lib/validation";
import { updateSubscriptionAction } from "../actions";
import { subscriptionToFormDefaults } from "../form-data";

/** Status badge tints — the same language as the subscriptions explorer. */
const STATUS_TINT: Record<string, string> = {
  ACTIVE: "bg-primary/10 text-primary border-primary/20",
  TRIAL: "bg-warning-soft text-warning border-warning-border",
  PAUSED: "bg-secondary text-secondary-foreground border-border",
  CANCELLED: "bg-destructive/10 text-destructive border-destructive/20",
  EXPIRED: "bg-secondary text-secondary-foreground border-border",
};

export default async function SubscriptionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const sub = await getSubscription(user.id, id);
  if (!sub) notFound();

  const [charges, priceHistory, categories, paymentMethods] = await Promise.all([
    listCharges(user.id, id),
    listPriceHistory(user.id, id),
    listCategories(user.id),
    listPaymentMethods(user.id),
  ]);

  async function submitEdit(values: SubscriptionInput) {
    "use server";
    return updateSubscriptionAction(id, values);
  }

  const stats = [
    { label: "Charge", value: `${formatMoney(sub.amountMinor, sub.currency)} · ${describeInterval(sub.intervalCount, sub.intervalUnit).toLowerCase()}` },
    { label: "Normalized monthly", value: formatMoney(sub.monthlyMinor, sub.currency) },
    { label: "Normalized yearly", value: formatMoney(sub.yearlyMinor, sub.currency) },
    {
      label: "Next billing",
      value: sub.nextBillingDate
        ? `${format(sub.nextBillingDate, "MMM d, yyyy")}${sub.daysUntilNextBilling === 0 ? " (today)" : sub.daysUntilNextBilling === 1 ? " (tomorrow)" : ` (in ${sub.daysUntilNextBilling} days)`}`
        : "—",
    },
    { label: "Started", value: format(sub.startDate, "MMM d, yyyy") },
    { label: "Payment method", value: sub.paymentMethod?.name ?? "Not recorded" },
  ];

  return (
    <div className="space-y-6">
      <Link href="/app/subscriptions" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All subscriptions
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <ProviderChip name={sub.provider ?? sub.name} size="lg" />
          <div>
            <h1 className="font-display text-[28px] font-semibold tracking-[-0.02em] sm:text-3xl">{sub.name}</h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              {sub.provider && <span>{sub.provider}</span>}
              {sub.category && (
                <Badge variant="secondary">
                  <span className="mr-1.5 size-2 rounded-full" style={{ backgroundColor: sub.category.color }} />
                  {sub.category.name}
                </Badge>
              )}
              <Badge variant="outline" className={STATUS_TINT[sub.status]}>
                {sub.status.charAt(0) + sub.status.slice(1).toLowerCase()}
              </Badge>
              {sub.archivedAt && <Badge variant="outline">Archived</Badge>}
              {sub.website && (
                <a href={sub.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                  Website <ExternalLink className="size-3" />
                </a>
              )}
            </p>
            {sub.tags.length > 0 && (
              <p className="mt-2 flex flex-wrap gap-1.5">
                {sub.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="font-normal">
                    #{tag}
                  </Badge>
                ))}
              </p>
            )}
          </div>
        </div>
        <SubscriptionDetailActions
          id={sub.id}
          name={sub.name}
          status={sub.status}
          archived={sub.archivedAt !== null}
          defaultChargeAmount={minorToDecimalString(sub.amountMinor, sub.currency)}
          edit={{
            defaults: subscriptionToFormDefaults(sub),
            categories: categories.map((c) => ({ id: c.id, name: c.name })),
            paymentMethods: paymentMethods.map((p) => ({ id: p.id, name: p.name })),
            onSubmit: submitEdit,
          }}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="pb-1">
              <CardTitle className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {stat.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-display text-lg font-semibold tracking-[-0.01em] tabular-nums">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {sub.trialEndsAt && (
        <Card className="border-warning-border bg-warning-soft/50">
          <CardContent className="flex items-start gap-3.5 py-4 text-sm">
            <IconTile icon={CalendarClock} tone="warning" size="sm" />
            <p className="pt-1.5">
              Free trial ends <strong>{format(sub.trialEndsAt, "MMMM d, yyyy")}</strong>. After that this
              converts to {formatMoney(sub.amountMinor, sub.currency)} per billing period unless cancelled.
            </p>
          </CardContent>
        </Card>
      )}

      {sub.notes && (
        <Card>
          <CardHeader className="pb-2">
            <CardHeading icon={Pencil} title="Notes" />
          </CardHeader>
          <CardContent className="whitespace-pre-wrap text-sm text-muted-foreground">{sub.notes}</CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardHeading icon={Receipt} title="Charge history" />
          </CardHeader>
          <CardContent>
            {charges.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">
                No charges recorded yet. Use “Record charge” when a payment lands.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Note</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {charges.map((charge) => (
                    <TableRow key={charge.id}>
                      <TableCell>{format(charge.chargedAt, "MMM d, yyyy")}</TableCell>
                      <TableCell className="text-muted-foreground">{charge.note ?? "—"}</TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {formatMoney(charge.amountMinor, charge.currency)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardHeading icon={TrendingUp} title="Price history" />
          </CardHeader>
          <CardContent>
            {priceHistory.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">No price changes recorded.</p>
            ) : (
              <ul className="space-y-2">
                {priceHistory.map((point, index) => {
                  const older = priceHistory[index + 1];
                  const delta = older ? point.amountMinor - older.amountMinor : 0;
                  return (
                    <li key={point.id} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{format(point.effectiveAt, "MMM d, yyyy")}</span>
                      <span className="font-medium tabular-nums">
                        {formatMoney(point.amountMinor, point.currency)}
                        {delta !== 0 && (
                          <span className={delta > 0 ? "ml-2 text-destructive" : "ml-2 text-primary"}>
                            {delta > 0 ? "▲" : "▼"} {formatMoney(Math.abs(delta), point.currency)}
                          </span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <p className="text-xs text-muted-foreground">
        Added {format(sub.createdAt, "MMM d, yyyy")} · last updated {format(sub.updatedAt, "MMM d, yyyy")}
      </p>
    </div>
  );
}
