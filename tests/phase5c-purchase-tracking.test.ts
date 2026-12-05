import { describe, expect, it } from "vitest";
import { purchaseEventId, isPurchaseEligible, normalizePhoneForMeta } from "../src/lib/purchase-attribution";
import { buildMetaPurchaseEvent, capiConfigured } from "../src/lib/meta-capi";

const purchaseOrder = {
  number: "KD-20260001",
  paymentMethod: "COD" as const,
  paymentStatus: "PENDING",
  total: { toString: () => "1580.00" },
  phone: "01712345678",
  email: "Buyer@Example.Com",
  items: [{ id: "item1", productId: "product1", sku: "SKU1", quantity: 2, unitPrice: { toString: () => "750" } }],
};

describe("KINGDROPP purchase attribution and deduplication", () => {
  it("uses one deterministic Meta event ID for browser and server", () => {
    expect(purchaseEventId("KD-20260001")).toBe("kingdropp-purchase:KD-20260001");
    expect(purchaseEventId("KD-20260001")).toBe(purchaseEventId(purchaseOrder.number));
  });
  it("tracks COD placement, but only counts paid bKash purchases", () => {
    expect(isPurchaseEligible("COD", "PENDING")).toBe(true);
    expect(isPurchaseEligible("BKASH", "PROCESSING")).toBe(false);
    expect(isPurchaseEligible("BKASH", "PAID")).toBe(true);
  });
  it("normalizes Bangladesh phone numbers before SHA-256 hashing", () => {
    expect(normalizePhoneForMeta("01712345678")).toBe("8801712345678");
    expect(normalizePhoneForMeta("+880 1712345678")).toBe("8801712345678");
    expect(normalizePhoneForMeta("123")).toBeNull();
  });
  it("keeps server-side CAPI opt-in only", () => {
    expect(capiConfigured({})).toBe(false);
    expect(capiConfigured({ META_CAPI_ENABLED: "true", META_PIXEL_ID: "123", META_CAPI_ACCESS_TOKEN: "secret" })).toBe(true);
    expect(capiConfigured({ META_CAPI_ENABLED: "true", META_PIXEL_ID: "123" })).toBe(false);
  });
  it("builds a properly attributed BDT purchase without raw email or phone", () => {
    const event = buildMetaPurchaseEvent(purchaseOrder, 1800000000, "https://kingdrop.vercel.app");
    expect(event).toMatchObject({
      event_name: "Purchase",
      event_id: "kingdropp-purchase:KD-20260001",
      event_source_url: "https://kingdrop.vercel.app/checkout/success/KD-20260001",
      custom_data: { currency: "BDT", value: 1580, order_id: "KD-20260001", num_items: 2 },
    });
    expect(event?.user_data.em?.[0]).toMatch(/^[a-f0-9]{64}$/);
    expect(event?.user_data.ph?.[0]).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(event)).not.toContain("Buyer@Example.Com");
    expect(JSON.stringify(event)).not.toContain("01712345678");
  });
  it("never sends an unpaid bKash purchase", () => {
    const unpaid = { ...purchaseOrder, paymentMethod: "BKASH" as const };
    expect(buildMetaPurchaseEvent(unpaid, 1800000000, "https://kingdrop.vercel.app")).toBeNull();
  });
});
