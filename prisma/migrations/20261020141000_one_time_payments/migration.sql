-- CreateTable
CREATE TABLE "one_time_payment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "vendor" TEXT,
    "amountMinor" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "paidAt" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "categoryId" TEXT,
    "paymentMethodId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "one_time_payment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "one_time_payment_userId_paidAt_idx" ON "one_time_payment"("userId", "paidAt");

-- CreateIndex
CREATE INDEX "one_time_payment_userId_categoryId_idx" ON "one_time_payment"("userId", "categoryId");

-- AddForeignKey
ALTER TABLE "one_time_payment" ADD CONSTRAINT "one_time_payment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "one_time_payment" ADD CONSTRAINT "one_time_payment_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "one_time_payment" ADD CONSTRAINT "one_time_payment_paymentMethodId_fkey" FOREIGN KEY ("paymentMethodId") REFERENCES "payment_method"("id") ON DELETE SET NULL ON UPDATE CASCADE;
