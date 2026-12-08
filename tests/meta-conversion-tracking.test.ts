import { describe, expect, it } from "vitest";
import { buildMetaPurchaseEvent, capiConfigured } from "../src/lib/meta-capi";
import { isPurchaseEligible, normalizePhoneForMeta, purchaseEventId } from "../src/lib/purchase-attribution";

const order = {
  number: "KD-20260042" as const,
  paymentMethod: "COD" as const,
  paymentStatus: "PENDING",
  total: { toString: () => "1350" },
  phone: "01726006111",
  email: "someone@example.com",
  items: [{ id: "item-1", productId: "product-123", sku: "TSH-01", quantity: 2, unitPrice: { toString: () => "600" } }],
};

describe("Meta Pixel and CAPI Purchase matching", () => {
  it("uses the same deterministic purchase event ID for every retry", () => {
    expect(purchaseEventId(order.number)).toBe("kingdropp-purchase:KD-20260042");
    expect(purchaseEventId(order.number)).toBe(purchaseEventId(order.number));
  });
  it("tracks COD placed once and only paid online orders", () => {
    expect(isPurchaseEligible("COD", "PENDING")).toBe(true);
    expect(isPurchaseEligible("BKASH", "PROCESSING")).toBe(false);
    expect(isPurchaseEligible("BKASH", "PAID")).toBe(true);
  });
  it("sends real order confirmation URL, BDT amount and hashed identifiers", () => {
    const event = buildMetaPurchaseEvent(order, 1790000000, "https://kingdrop-delta.vercel.app");
    expect(event?.event_id).toBe(purchaseEventId(order.number));
    expect(event?.event_source_url).toBe("https://kingdrop-delta.vercel.app/checkout/success/KD-20260042");
    expect(event?.custom_data.currency).toBe("BDT");
    expect(event?.custom_data.value).toBe(1350);
    expect(event?.custom_data.contents[0].quantity).toBe(2);
    expect(event?.user_data.ph?.[0]).toMatch(/^[a-f0-9]{64}$/);
    expect(event?.user_data.ph?.[0]).not.toContain("01726006111");
    expect(event?.user_data.em?.[0]).toMatch(/^[a-f0-9]{64}$/);
  });
  it("does not generate Purchase for unpaid bKash", () => {
    expect(buildMetaPurchaseEvent({ ...order, paymentMethod: "BKASH", paymentStatus: "PENDING" }, 1790000000, "https://kingdrop-delta.vercel.app")).toBeNull();
  });
  it("normalizes valid Bangladesh phones", () => {
    expect(normalizePhoneForMeta("01726006111")).toBe("8801726006111");
    expect(normalizePhoneForMeta("+8801726006111")).toBe("8801726006111");
  });
  it("remains off by default until token/pixel opt-in", () => {
    expect(capiConfigured({})).toBe(false);
    expect(capiConfigured({ META_CAPI_ENABLED: "true", META_PIXEL_ID: "123", META_CAPI_ACCESS_TOKEN: "test" })).toBe(true);
  });
});
