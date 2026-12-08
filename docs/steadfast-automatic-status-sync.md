# KINGDROPP — automatic Steadfast courier status synchronization

## Existing functionality reused
The existing `syncSteadfastShipment` function fetches the Steadfast status using the consignment ID, optionally fetches tracking history by invoice, de-duplicates tracking events, writes the current courier status and audit logs to Neon, and marks an order `DELIVERED` only on the final Steadfast `delivered` state while the order is `READY_TO_SHIP` or `SHIPPED`. The Telegram order message can then be edited rather than sending a duplicate.

## New scheduled worker
- A protected GET endpoint exists at `/api/cron/steadfast-status`.
- Vercel invokes it at **01:15 UTC daily** (07:15 Bangladesh time), subject to the Vercel plan's cron timing guarantees. This daily schedule works on Hobby plans.
- The worker polls up to **8 oldest-synced** eligible shipments each run, sequentially to avoid bursts, and allows manual refresh to continue working.
- Active orders are eligible. Recently delivered/returned orders (within 14 days of order modification) are checked for late return/cancellation reports.
- For a new courier status, new tracking events, or final delivery, the same Telegram order card is refreshed. An isolated Telegram error doesn't roll back the recorded courier update.
- Return, failed-delivery, cancellation, partial-delivery and pending-approval statuses update the **courier shipment history** and Telegram, but do **not** automatically change the order to RETURNED/CANCELLED or restore inventory. Staff handle those decisions.
- Orders marked CANCELLED internally are not polled. This avoids accidental inventory reversal.
- The scheduled endpoint returns aggregate results and errors, never API secrets.

## Environment / enablement
In **Production Vercel environment variables** add:
```dotenv
CRON_SECRET=<generate-secure-random-string>
STEADFAST_AUTO_SYNC_ENABLED=true
```
If `CRON_SECRET` already exists for your notification cron, **reuse its existing value**. Do not replace it needlessly.
The deployment must already have `INTEGRATION_ENCRYPTION_KEY` and saved working Steadfast API credentials in Admin. No new Steadfast API env vars are needed.

For local testing, use the same variables in the local `.env`; a Vercel cron does not run on localhost. To invoke this protected endpoint manually from PowerShell:
```powershell
$cronSecret = Read-Host "Enter CRON_SECRET"
Invoke-RestMethod -Uri "https://kingdrop-delta.vercel.app/api/cron/steadfast-status" -Headers @{Authorization="Bearer $cronSecret"}
```
Never paste the secret into chat or logs. The cron will return `enabled:false` if the flag is off.

## Production acceptance checks
1. Deploy commit and confirm Vercel registered the new cron.
2. Confirm `CRON_SECRET` and `STEADFAST_AUTO_SYNC_ENABLED=true` are saved in Production and redeploy.
3. Manually invoke the protected endpoint to run an immediate bounded check. Expect `ok:true` plus `examined/updated/autoDelivered/failed` counters.
4. If a shipment changes on Steadfast, check the order's courier status/tracking in Admin, its Telegram card, and status history. Final confirmed `delivered` can set the KINGDROPP order `DELIVERED`.
5. If Steadfast reports `returned` or `cancelled`, ensure the courier status/history appears but the order and inventory are **not** automatically finalized.
6. Use manual **Refresh Courier Status** or Admin bulk refresh to obtain newer results between scheduled runs.
7. Inspect Vercel Function logs for partial failures; the batch continues past individual provider errors.

## Operational limitations
- Vercel Hobby supports daily cron scheduling; frequent (hourly or 15-minute) polling requires a paid Vercel plan or separately configured external scheduler.
- Only 8 shipments are checked per daily run. For larger volumes, add a durable queue/batching mechanism and increase worker capacity; until then use manual bulk refresh.
- This is polling, not an event-driven Steadfast webhook. Availability of new statuses depends on Steadfast's API.
- Vercel schedule expression is UTC and cron timing can vary.
