import { Receipt } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { PaymentsManager } from "@/components/payments-manager";
import { requireUser } from "@/lib/session";
import { listCategories } from "@/lib/services/categories";
import {
  getOneTimePaymentSummary,
  listOneTimePayments,
} from "@/lib/services/one-time-payments";
import { listPaymentMethods } from "@/lib/services/payment-methods";

export const metadata = { title: "One-time payments" };

export default async function PaymentsPage() {
  const user = await requireUser();
  const [payments, summary, categories, methods] = await Promise.all([
    listOneTimePayments(user.id),
    getOneTimePaymentSummary(user.id),
    listCategories(user.id),
    listPaymentMethods(user.id),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Receipt}
        title="One-time payments"
        description="Charges that don't renew — setup fees, domains, one-off licenses — tracked apart from your subscriptions."
      />
      <PaymentsManager
        defaultCurrency={summary.currency}
        summary={summary}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        paymentMethods={methods.map((m) => ({ id: m.id, name: m.name, last4: m.last4 }))}
        items={payments.map((p) => ({
          id: p.id,
          name: p.name,
          vendor: p.vendor,
          amountMinor: p.amountMinor,
          currency: p.currency,
          paidAt: p.paidAt.toISOString(),
          notes: p.notes,
          tags: p.tags,
          category: p.category
            ? {
                id: p.category.id,
                name: p.category.name,
                color: p.category.color,
                icon: p.category.icon,
              }
            : null,
          paymentMethod: p.paymentMethod
            ? { id: p.paymentMethod.id, name: p.paymentMethod.name, last4: p.paymentMethod.last4 }
            : null,
        }))}
      />
    </div>
  );
}
