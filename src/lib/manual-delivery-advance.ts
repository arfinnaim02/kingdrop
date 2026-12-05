/** Manual delivery-charge advance for COD orders while online bKash is disabled. */
export const KINGDROPP_ADVANCE_MERCHANT_NUMBER = "01833672590";

export function manualDeliveryAdvanceRequired({
  outsideDhaka,
  codSelected,
  bkashEnabled,
}: {
  outsideDhaka: boolean;
  codSelected: boolean;
  bkashEnabled: boolean;
}): boolean {
  return outsideDhaka && codSelected && !bkashEnabled;
}

/**
 * A manual advance is a payment instruction, never confirmation of payment.
 * Admin must verify the transaction before marking the delivery advance paid.
 */
export function manualAdvanceMessage(amount: string): string {
  return `Outside Dhaka: ${amount} delivery charge must be paid in advance to bKash Merchant ${KINGDROPP_ADVANCE_MERCHANT_NUMBER}. Our team will contact you shortly with payment instructions and verify the payment before dispatch. The remaining amount is Cash on Delivery.`;
}
