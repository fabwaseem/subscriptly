import { CreditCard } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { PaymentMethodsManager } from "@/components/payment-methods-manager";
import { requireUser } from "@/lib/session";
import { listPaymentMethods } from "@/lib/services/payment-methods";

export const metadata = { title: "Payment methods" };

export default async function PaymentMethodsPage() {
  const user = await requireUser();
  const methods = await listPaymentMethods(user.id);

  return (
    <div className="space-y-5">
      <PageHeader
        icon={CreditCard}
        title="Payment methods"
        description="Track which card or account each subscription charges — metadata only, no real payment details."
      />
      <PaymentMethodsManager
        items={methods.map((m) => ({
          id: m.id,
          name: m.name,
          type: m.type,
          brand: m.brand,
          last4: m.last4,
          expiryMonth: m.expiryMonth,
          expiryYear: m.expiryYear,
          isDefault: m.isDefault,
          count: m._count.subscriptions,
        }))}
      />
    </div>
  );
}
