import { formatMoney, minorToDecimalString } from "../money";
import type { getDashboardData } from "../services/dashboard";
import type { OneTimePaymentRow } from "../services/one-time-payments";
import type { SubscriptionView } from "../services/subscriptions";

/**
 * JSON shapes returned to AI agents (MCP + REST). Compact but complete:
 * ids are always included so agents can chain calls, money is exposed both
 * as minor units (exact) and as a decimal string (readable), and dates are
 * ISO strings. Nothing here re-implements billing math — every derived
 * number comes from the app's own services.
 */

function iso(date: Date | null | undefined): string | null {
  return date ? date.toISOString() : null;
}

export function serializeSubscription(view: SubscriptionView) {
  return {
    id: view.id,
    name: view.name,
    provider: view.provider,
    website: view.website,
    description: view.description,
    amount: minorToDecimalString(view.amountMinor, view.currency),
    amountMinor: view.amountMinor,
    currency: view.currency,
    intervalCount: view.intervalCount,
    intervalUnit: view.intervalUnit,
    billingAnchor: iso(view.billingAnchor),
    startDate: iso(view.startDate),
    trialEndsAt: iso(view.trialEndsAt),
    nextBillingDate: iso(view.nextBillingDate),
    daysUntilNextBilling: view.daysUntilNextBilling,
    monthlyAmount: minorToDecimalString(view.monthlyMinor, view.currency),
    yearlyAmount: minorToDecimalString(view.yearlyMinor, view.currency),
    status: view.status,
    notes: view.notes,
    tags: view.tags,
    archived: view.archivedAt !== null,
    archivedAt: iso(view.archivedAt),
    category: view.category ? { id: view.category.id, name: view.category.name } : null,
    paymentMethod: view.paymentMethod
      ? { id: view.paymentMethod.id, name: view.paymentMethod.name }
      : null,
    createdAt: iso(view.createdAt),
    updatedAt: iso(view.updatedAt),
  };
}

export type SerializedSubscription = ReturnType<typeof serializeSubscription>;

interface CategoryRow {
  id: string;
  name: string;
  color: string;
  icon: string | null;
  isDefault: boolean;
  createdAt: Date;
  _count?: { subscriptions: number };
}

export function serializeCategory(row: CategoryRow) {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    icon: row.icon,
    isDefault: row.isDefault,
    subscriptionCount: row._count?.subscriptions ?? undefined,
    createdAt: iso(row.createdAt),
  };
}

interface PaymentMethodRow {
  id: string;
  name: string;
  type: string;
  brand: string | null;
  last4: string | null;
  expiryMonth: number | null;
  expiryYear: number | null;
  isDefault: boolean;
  createdAt: Date;
  _count?: { subscriptions: number };
}

export function serializePaymentMethod(row: PaymentMethodRow) {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    brand: row.brand,
    last4: row.last4,
    expiryMonth: row.expiryMonth,
    expiryYear: row.expiryYear,
    isDefault: row.isDefault,
    subscriptionCount: row._count?.subscriptions ?? undefined,
    createdAt: iso(row.createdAt),
  };
}

export function serializeOneTimePayment(row: OneTimePaymentRow) {
  return {
    id: row.id,
    name: row.name,
    vendor: row.vendor,
    amount: minorToDecimalString(row.amountMinor, row.currency),
    amountMinor: row.amountMinor,
    currency: row.currency,
    paidAt: iso(row.paidAt),
    notes: row.notes,
    tags: row.tags,
    category: row.category ? { id: row.category.id, name: row.category.name } : null,
    paymentMethod: row.paymentMethod
      ? { id: row.paymentMethod.id, name: row.paymentMethod.name }
      : null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

export type SerializedOneTimePayment = ReturnType<typeof serializeOneTimePayment>;

type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;

function money(minor: number, currency: string) {
  return {
    amount: minorToDecimalString(minor, currency),
    amountMinor: minor,
    currency,
    formatted: formatMoney(minor, currency),
  };
}

export function serializeDashboardSummary(data: DashboardData) {
  return {
    currency: data.currency,
    otherCurrencies: data.otherCurrencies,
    monthlyTotal: money(data.monthlyTotalMinor, data.currency),
    yearlyTotal: money(data.yearlyTotalMinor, data.currency),
    dueNext7Days: money(data.dueNext7DaysMinor, data.currency),
    activeCount: data.activeCount,
    trialCount: data.trialCount,
    totalCount: data.totalCount,
    savingsMonthly: money(data.savingsMonthlyMinor, data.currency),
    savingsCount: data.savingsCount,
    upcomingRenewals: data.upcoming.map((entry) => ({
      subscriptionId: entry.subscription.id,
      name: entry.subscription.name,
      date: iso(entry.date),
      daysUntil: entry.daysUntil,
      amount: minorToDecimalString(entry.amountMinor, entry.currency),
      amountMinor: entry.amountMinor,
      currency: entry.currency,
    })),
  };
}
