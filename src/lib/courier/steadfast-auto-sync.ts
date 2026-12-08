import { db } from "@/lib/db";
import { SteadfastClient, STEADFAST_PROVIDER } from "@/lib/courier/steadfast";
import { syncSteadfastShipment } from "@/lib/courier/steadfast-sync";
import { refreshTelegramOrderMessage } from "@/lib/telegram";

export const AUTO_STEADFAST_BATCH_LIMIT = 8;

/**
 * A small bounded batch is deliberate: every shipment may use two Steadfast
 * requests, and the job must finish on serverless hosting.
 *
 * Oldest syncs are checked first, so an active backlog makes progress across
 * runs rather than repeatedly checking just the newest shipments.
 */
export async function runAutomaticSteadfastSync(limit = AUTO_STEADFAST_BATCH_LIMIT) {
  const integration = await db.integration.findUnique({
    where: { service_provider: { service: "COURIER", provider: STEADFAST_PROVIDER } },
    select: { enabled: true, secretCiphertext: true },
  });
  if (!integration?.enabled || !integration.secretCiphertext) {
    return { enabled: false, examined: 0, updated: 0, autoDelivered: 0, failed: 0, errors: [] as string[] };
  }

  const shipments = await db.courierShipment.findMany({
    where: {
      provider: STEADFAST_PROVIDER,
      consignmentId: { not: null },
      // Check active orders plus recently finalized orders: courier returns may
      // be reported after delivery. Never auto-reopen or restock cancelled orders.
      order: {
        OR: [
          { status: { in: ["NEW", "CONFIRMED", "PACKING", "READY_TO_SHIP", "SHIPPED", "RETURN_REQUESTED", "FAILED_DELIVERY"] } },
          {
            status: { in: ["DELIVERED", "RETURNED"] },
            updatedAt: { gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) },
          },
        ],
      },
    },
    select: { orderId: true },
    orderBy: [{ lastSyncedAt: "asc" }, { createdAt: "asc" }],
    take: Math.min(20, Math.max(1, Math.trunc(limit))),
  });

  if (shipments.length === 0) {
    return { enabled: true, examined: 0, updated: 0, autoDelivered: 0, failed: 0, errors: [] as string[] };
  }

  const steadfast = await SteadfastClient.fromDatabase();
  let updated = 0;
  let autoDelivered = 0;
  let failed = 0;
  const errors: string[] = [];

  // Sequential to avoid spiking Steadfast API rate limits or DB connections.
  for (const shipment of shipments) {
    try {
      const result = await syncSteadfastShipment({ orderId: shipment.orderId, steadfast });
      if (result.changed || result.trackingEventsAdded > 0 || result.autoDelivered) {
        updated += 1;
        if (result.autoDelivered) autoDelivered += 1;
        // Telegram failures must not roll back the persisted courier update.
        try {
          await refreshTelegramOrderMessage(result.orderId);
        } catch (error) {
          console.error("Auto Steadfast Telegram refresh failed", { orderId: result.orderId, error });
        }
      }
    } catch (error) {
      failed += 1;
      errors.push(shipment.orderId);
      console.error("Automatic Steadfast sync failed", { orderId: shipment.orderId, error });
    }
  }

  return { enabled: true, examined: shipments.length, updated, autoDelivered, failed, errors };
}
