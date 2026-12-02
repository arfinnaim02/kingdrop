# KINGDROPP Phase 5C — Analytics and Conversion Tracking

## Deployment status
This change is intentionally on a **feature branch**. Do not merge to main until local testing is complete. Vercel production settings have not been modified.

## What is implemented
- The existing customer-facing tracking is **Meta Pixel (browser)** + **Google Tag Manager dataLayer**; GA4 requires the appropriate tags, triggers and measurement ID inside the GTM workspace. This change does not claim GA4 is automatically configured.
- PageView, ViewContent, AddToCart, and InitiateCheckout retain the existing event names.
- PageView now retries briefly until the asynchronously injected tracking configuration becomes available, avoiding missed initial loads while suppressing repeated effects for the same route.
- Browser Purchase sends a deterministic Meta Pixel eventID `kingdropp-purchase:KD-...`. GA4-style GTM purchase retains a unique transaction_id equal to the order number.
- An opt-in server Meta CAPI Purchase sender shares the same `event_id`, with normalized SHA-256 email/phone (when present), BDT values, and accurate order success URL.
- COD order placement qualifies as Purchase under the store's existing policy; bKash qualifies only when PAID. Do not count payment initiation or delivery-advance payment as an additional Purchase.
- The browser success page already deduplicates purchase events across refreshes using localStorage keyed by order number. The bKash callback's existing paid guard is preserved.
- CAPI delivery is best-effort; it is not a persistent outbox with retry guarantees. Additional provider-side deduplication and Google Tag Manager configuration must be checked when production enabled.

## Optional local configuration
Keep `META_CAPI_ENABLED` unset/false until ready to test with an isolated Meta Pixel and test event code. In a local development .env file (never commit secrets):

```env
META_CAPI_ENABLED=false
# META_PIXEL_ID=<TEST_PIXEL_ID>
# META_CAPI_ACCESS_TOKEN=<PRIVATE_TEST_ACCESS_TOKEN>
# META_CAPI_SITE_URL=https://kingdrop.vercel.app
# META_CAPI_TEST_EVENT_CODE=<META_TEST_EVENTS_CODE>
# META_GRAPH_API_VERSION=v27.0
```

For a genuine CAPI test, set `META_CAPI_ENABLED=true` and provide `META_CAPI_TEST_EVENT_CODE`; in local development the server refuses to send without this code, protecting the real ads dataset. CAPI is sent from the server and requires a real valid access token even in local dev. `META_CAPI_SITE_URL` must use your real HTTPS storefront URL rather than localhost for the production event source.

**The Meta Pixel ID configured in the KINGDROPP admin tracking settings must match META_PIXEL_ID** for Pixel/CAPI deduplication. Don't separately configure the same Pixel/GA4 events in GTM and the app or you could double-count.

## Local steps
1. In a local git worktree or after stashing changes, switch to `feature/phase5c-tracking-dedup`. Do not modify production credentials.
2. Run `npm ci`, `npx prisma generate`, `npm run typecheck`, `npm test`, `npm run dev`.
3. Use a **Neon development branch**, not the live database, for test purchases.
4. On localhost, check browser DevTools `window.dataLayer` after PageView, product ViewContent, AddToCart, InitiateCheckout, and successful checkout; inspect event names, `currency: BDT`, `transaction_id`, total and product IDs.
5. Verify the Meta Pixel Purchase event has `eventID: kingdropp-purchase:<orderNumber>` using Meta Pixel Helper / Test Events. Do not submit real conversions to an active advertising Pixel from local development.
6. COD: confirm one browser Purchase on the authorized success page; refreshing should not send another. Confirm only one order and one inventory debit.
7. bKash (sandbox): no Purchase on payment initiation/pending/failure; a successful PAID callback becomes eligible on success page.
8. If enabling CAPI in a safe test environment, compare server `event_id` and browser `eventID` and confirm Meta deduplicates them. The server sends without exposing the access token in browser code.
9. Configure a GA4 Configuration/Google tag in GTM and ecommerce event tags/triggers mapped to the existing dataLayer events; use GTM Preview and GA4 DebugView to confirm purchase `transaction_id` and currency.

## Rollback
Leave `META_CAPI_ENABLED=false` to disable all server dispatch. Keep the feature branch unmerged until tests pass. Nothing in this PR requires a Prisma migration.

## Known limitations
- GA4/Pixel actual delivery depends on connected admin tracking settings, external network access and GTM workspace configuration.
- CAPI best-effort delivery is not a durable queue. Meta may deduplicate repeat delivery attempts sharing event_id; verify in Events Manager.
- COD Purchase measures order placement rather than completed/collected revenue; reporting should distinguish from delivered sales.
- Test event data from local checkout should not be mixed with real ads reporting.
