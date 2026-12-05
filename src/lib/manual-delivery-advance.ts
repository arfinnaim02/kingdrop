/** Manual outside-Dhaka COD advance: not an online payment confirmation. */
export const KINGDROPP_ADVANCE_PERSONAL_NUMBER = "01726006111";

/** Kept as an alias to avoid mismatched number references across existing pages. */
export const KINGDROPP_ADVANCE_MERCHANT_NUMBER = KINGDROPP_ADVANCE_PERSONAL_NUMBER;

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

export function paymentReferenceName(customerName: string): string {
  return customerName.trim().replace(/\s+/g, " ");
}

/** The customer's name is their bKash reference; staff additionally checks TrxID. */
export function manualAdvanceMessage(amount: string, customerName: string): string {
  const reference = paymentReferenceName(customerName);
  return `Outside Dhaka: Pay the ${amount} delivery charge in advance via bKash Send Money to personal number ${KINGDROPP_ADVANCE_PERSONAL_NUMBER}. Use ${reference ? `"${reference}"` : "your full order name"} in the bKash Reference field for faster verification. Our team will contact you shortly to confirm the payment details. Keep your bKash transaction ID (TrxID) and share it with our team. We will verify receipt before dispatch; the remaining balance is Cash on Delivery.`;
}

/** Only accept an independently verified transaction ID as evidence of payment. */
export function validateAdvanceVerification(
  amount: number,
  deliveryCharge: number,
  transactionId: string,
  verified: boolean,
): string | null {
  if (!Number.isFinite(amount) || amount < 0 || (amount !== 0 && amount !== deliveryCharge)) {
    return "Advance amount must be zero or equal the full delivery charge.";
  }
  if (amount === 0) return null;
  if (!verified) return "Confirm that you independently verified the payment in the bKash account.";
  if (!/^[a-zA-Z0-9_-]{6,40}$/.test(transactionId.trim())) {
    return "Enter a valid bKash transaction ID (TrxID), 6–40 letters/numbers.";
  }
  return null;
}

/** Centralized courier preflight, shared by Admin and Telegram booking paths. */
export function requiresVerifiedAdvanceForCourier(order: {
  paymentMethod: string;
  district: string;
  deliveryCharge: number;
  deliveryAdvancePaid: number;
}): boolean {
  return order.paymentMethod === "COD"
    && order.district.trim().toLowerCase() !== "dhaka"
    && order.deliveryCharge > 0
    && order.deliveryAdvancePaid < order.deliveryCharge;
}
