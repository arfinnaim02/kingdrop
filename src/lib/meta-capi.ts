import { normalizeTrackingConfig } from "@/lib/tracking-config";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { isPurchaseEligible, normalizePhoneForMeta, purchaseEventId } from "@/lib/purchase-attribution";

function hashPII(value: string) {
  return createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

export function capiConfigured(env: Record<string, string | undefined> = process.env) {
  return env.META_CAPI_ENABLED === "true"
    && /^\d+$/.test(env.META_PIXEL_ID ?? "")
    && Boolean(env.META_CAPI_ACCESS_TOKEN);
}

type PurchaseOrder = {
  number: string;
  paymentMethod: "COD" | "BKASH";
  paymentStatus: string;
  total: { toString(): string };
  phone: string;
  email: string | null;
  items: Array<{
    id: string;
    productId: string | null;
    sku: string;
    quantity: number;
    unitPrice: { toString(): string };
  }>;
};

/** Pure payload builder; no raw customer identifiers leave the server. */
export function buildMetaPurchaseEvent(order: PurchaseOrder, nowSeconds: number, siteUrl: string) {
  if (!isPurchaseEligible(order.paymentMethod, order.paymentStatus)) return null;
  const phone = normalizePhoneForMeta(order.phone);
  const email = order.email?.trim().toLowerCase();
  const user_data: Record<string, string[]> = {};
  if (phone) user_data.ph = [hashPII(phone)];
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) user_data.em = [hashPII(email)];

  return {
    event_name: "Purchase",
    event_time: nowSeconds,
    event_id: purchaseEventId(order.number),
    action_source: "website",
    event_source_url: `${siteUrl.replace(/\/$/, "")}/checkout/success/${encodeURIComponent(order.number)}`,
    user_data,
    custom_data: {
      currency: "BDT",
      value: Number(order.total),
      order_id: order.number,
      content_type: "product",
      content_ids: order.items.map((item) => item.productId ?? item.sku ?? item.id),
      contents: order.items.map((item) => ({
        id: item.productId ?? item.sku ?? item.id,
        quantity: item.quantity,
        item_price: Number(item.unitPrice),
      })),
      num_items: order.items.reduce((sum, item) => sum + item.quantity, 0),
    },
  };
}

/** Opt-in event transport. Never throw into checkout or payment callbacks. */
export async function sendMetaCapiPurchase(orderId: string): Promise<void> {
  if (!capiConfigured()) return;
  // Local development must use an explicit Meta Test Events code.
  if (process.env.NODE_ENV !== "production" && !process.env.META_CAPI_TEST_EVENT_CODE) return;
  const pixelId = process.env.META_PIXEL_ID!;
  const accessToken = process.env.META_CAPI_ACCESS_TOKEN!;
  const siteUrl = process.env.META_CAPI_SITE_URL?.trim();
  if (!siteUrl || !/^https:\/\//.test(siteUrl)) {
    console.error("Meta CAPI requires META_CAPI_SITE_URL (HTTPS).");
    return;
  }
  try {
    const order = await db.order.findUnique({
      where: { id: orderId },
      select: {
        number: true, paymentMethod: true, paymentStatus: true,
        total: true, phone: true, email: true,
        items: { select: { id: true, productId: true, sku: true, quantity: true, unitPrice: true } },
      },
    });
    if (!order) return;
    // Prevent a second/different Meta dataset from receiving Purchase events.
    // Admin Pixel must be enabled and match the server-side dataset ID.
    const trackingSetting = await db.storeSetting.findUnique({
      where: { key: "tracking" },
      select: { value: true },
    });
    const pixelConfig = normalizeTrackingConfig(trackingSetting?.value).metaPixel;
    if (!pixelConfig.enabled || pixelConfig.pixelId !== pixelId) {
      console.error("Meta CAPI disabled: Admin Pixel and META_PIXEL_ID do not match.");
      return;
    }
    const event = buildMetaPurchaseEvent(order, Math.floor(Date.now() / 1000), siteUrl);
    if (!event) return;

    const graphVersion = /^v\d+\.\d+$/.test(process.env.META_GRAPH_API_VERSION ?? "")
      ? process.env.META_GRAPH_API_VERSION!
      : "v27.0";
    const endpoint = new URL(`https://graph.facebook.com/${graphVersion}/${pixelId}/events`);
    // Token stays server-side and is never logged or returned to the client.
    
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        data: [event],
        access_token: accessToken,
        ...(process.env.META_CAPI_TEST_EVENT_CODE
          ? { test_event_code: process.env.META_CAPI_TEST_EVENT_CODE }
          : {}),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(7_000),
    });
    if (!response.ok) {
      console.error("Meta CAPI Purchase delivery failed", { orderId, status: response.status });
    }
  } catch (error) {
    console.error("Meta CAPI Purchase transport error", { orderId, error: error instanceof Error ? error.name : "unknown" });
  }
}
