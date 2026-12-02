-- Phase 5A: safely add nullable idempotency metadata to existing orders.
-- Historical orders remain unchanged and valid.
ALTER TABLE "Order"
  ADD COLUMN "checkoutRequestId" TEXT,
  ADD COLUMN "checkoutRequestHash" TEXT;

CREATE UNIQUE INDEX "Order_checkoutRequestId_key" ON "Order"("checkoutRequestId");
