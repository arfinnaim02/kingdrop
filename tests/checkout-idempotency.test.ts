import { describe, expect, it } from "vitest";
import { checkoutRequestFingerprint, isSameCheckoutRequest } from "../src/lib/checkout-idempotency";

describe("checkout order retry protection", () => {
  const first = {
    checkoutRequestId: "991af9f1-e4b2-47fc-ade7-c809cc6c022b",
    fullName: "Test Buyer", phone: "01712345678",
    address: "Dhaka, Bangladesh", paymentMethod: "COD",
    items: [{ productId: "product-1", variantId: "variant-1", quantity: 1 }],
  };

  it("generates the same fingerprint for a true retry", () => {
    expect(checkoutRequestFingerprint(first)).toBe(checkoutRequestFingerprint({ ...first }));
  });

  it("rejects a changed order with a reused request ID", () => {
    const hash = checkoutRequestFingerprint(first);
    expect(isSameCheckoutRequest({ phone: first.phone, checkoutRequestHash: hash }, { phone: first.phone, hash })).toBe(true);
    expect(isSameCheckoutRequest({ phone: first.phone, checkoutRequestHash: hash }, { phone: first.phone, hash: checkoutRequestFingerprint({ ...first, items: [{ ...first.items[0], quantity: 2 }] }) })).toBe(false);
  });

  it("rejects a different phone even when the fingerprint string is copied", () => {
    const hash = checkoutRequestFingerprint(first);
    expect(isSameCheckoutRequest({ phone: first.phone, checkoutRequestHash: hash }, { phone: "01812345678", hash })).toBe(false);
  });
});
