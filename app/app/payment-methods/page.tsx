import { PaymentMethodsManager } from "@/components/payment-methods-manager";
import { requireUser } from "@/lib/session";
import { listPaymentMethods } from "@/lib/services/payment-methods";

export const metadata = { title: "Payment methods" };

export default async function PaymentMethodsPage() {
  const user = await requireUser();
  const methods = await listPaymentMethods(user.id);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Payment methods</h1>
        <p className="text-sm text-muted-foreground">
          Track which card or account each subscription charges — metadata only, no real payment details.
        </p>
      </div>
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
