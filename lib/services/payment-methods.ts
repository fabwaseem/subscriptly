import { prisma } from "../db";
import type { PaymentMethodInput } from "../validation";
import { logActivity } from "./activity";

/** Payment method metadata service (no real card data is ever stored). */

export async function listPaymentMethods(userId: string) {
  return prisma.paymentMethod.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    include: { _count: { select: { subscriptions: true } } },
  });
}

export async function createPaymentMethod(userId: string, input: PaymentMethodInput) {
  if (input.isDefault) {
    await prisma.paymentMethod.updateMany({ where: { userId }, data: { isDefault: false } });
  }
  const created = await prisma.paymentMethod.create({
    data: {
      userId,
      name: input.name,
      type: input.type,
      brand: input.brand ?? null,
      last4: input.last4 ? input.last4 : null,
      expiryMonth: input.expiryMonth ?? null,
      expiryYear: input.expiryYear ?? null,
      isDefault: input.isDefault,
    },
  });
  await logActivity(userId, "payment_method.created", "payment_method", created.id, { name: created.name });
  return created;
}

export async function updatePaymentMethod(userId: string, id: string, input: PaymentMethodInput) {
  const existing = await prisma.paymentMethod.findFirst({ where: { id, userId }, select: { id: true } });
  if (!existing) throw new Error("Payment method not found");
  if (input.isDefault) {
    await prisma.paymentMethod.updateMany({ where: { userId }, data: { isDefault: false } });
  }
  const updated = await prisma.paymentMethod.update({
    where: { id },
    data: {
      name: input.name,
      type: input.type,
      brand: input.brand ?? null,
      last4: input.last4 ? input.last4 : null,
      expiryMonth: input.expiryMonth ?? null,
      expiryYear: input.expiryYear ?? null,
      isDefault: input.isDefault,
    },
  });
  await logActivity(userId, "payment_method.updated", "payment_method", id, { name: updated.name });
  return updated;
}

export async function deletePaymentMethod(userId: string, id: string) {
  const result = await prisma.paymentMethod.deleteMany({ where: { id, userId } });
  if (result.count === 0) throw new Error("Payment method not found");
  await logActivity(userId, "payment_method.deleted", "payment_method", id);
}
