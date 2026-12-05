/** A stable Meta event ID shared by Pixel and optional CAPI.
 *  Repeated responses/callbacks for one order must use the same ID.
 */
export function purchaseEventId(orderNumber: string): string {
  if (!/^KD-[A-Z0-9-]{4,40}$/i.test(orderNumber)) {
    throw new Error("Invalid KINGDROPP order number for purchase tracking.");
  }
  return `kingdropp-purchase:${orderNumber}`;
}

export function isPurchaseEligible(paymentMethod: "COD" | "BKASH", paymentStatus: string): boolean {
  // Keep the existing store policy: COD placement is a conversion;
  // bKash is a conversion only after the payment is marked PAID.
  return paymentMethod === "COD" || paymentStatus === "PAID";
}

export function normalizePhoneForMeta(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (/^01\d{9}$/.test(digits)) return `88${digits}`;
  if (/^8801\d{9}$/.test(digits)) return digits;
  return null;
}
