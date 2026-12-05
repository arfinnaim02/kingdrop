import { afterEach, describe, expect, it, vi } from "vitest";
import { trackPurchase, trackAddToCart } from "../src/lib/tracking";
import { defaultTrackingConfig } from "../src/lib/tracking-config";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("KINGDROPP browser ecommerce tracking", () => {
  it("sends one stable purchase event_id to Meta and GA4 transaction_id through GTM", () => {
    const fbq = vi.fn();
    const dataLayer: Record<string, unknown>[] = [];
    vi.stubGlobal("window", {
      fbq,
      dataLayer,
      __KINGDROPP_TRACKING_CONFIG__: {
        ...defaultTrackingConfig,
        gtm: { enabled: true, containerId: "GTM-TEST" },
        metaPixel: { enabled: true, pixelId: "12345" },
      },
    });
    const ok = trackPurchase({
      transactionId: "KD-20260001",
      value: 1580,
      items: [{ id: "product-1", name: "T-Shirt", price: 1580, quantity: 1 }],
    });
    expect(ok).toBe(true);
    expect(fbq).toHaveBeenCalledWith(
      "track", "Purchase", expect.objectContaining({ currency: "BDT", value: 1580 }),
      { eventID: "kingdropp-purchase:KD-20260001" },
    );
    expect(dataLayer).toContainEqual({
      event: "purchase",
      ecommerce: expect.objectContaining({ transaction_id: "KD-20260001", currency: "BDT", value: 1580 }),
    });
  });

  it("keeps add_to_cart as a GA4-style commerce event", () => {
    const dataLayer: Record<string, unknown>[] = [];
    vi.stubGlobal("window", {
      dataLayer,
      __KINGDROPP_TRACKING_CONFIG__: {
        ...defaultTrackingConfig,
        gtm: { enabled: true, containerId: "GTM-TEST" },
      },
    });
    expect(trackAddToCart({ id: "p1", name: "Shirt", price: 500, quantity: 2 })).toBe(true);
    expect(dataLayer).toContainEqual({
      event: "add_to_cart",
      ecommerce: expect.objectContaining({ value: 1000, currency: "BDT" }),
    });
  });
});
