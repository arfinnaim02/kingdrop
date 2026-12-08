# KINGDROPP — Meta Pixel + Conversions API + GA4 conversion setup

## Source of truth
The checkout creates a unique `KD-...` order number. The existing browser Pixel and GTM dataLayer are controlled by the Admin tracking settings. The server Meta CAPI Purchase integration is opt-in and requires a matching Pixel ID.

### Browser events
| Funnel stage | Meta Pixel | GTM dataLayer (GA4 event) |
| --- | --- | --- |
| Page visits | PageView | page_view |
| Product details | ViewContent | view_item |
| Add to cart | AddToCart | add_to_cart |
| Checkout begins | InitiateCheckout | begin_checkout |
| Successful order | Purchase | purchase |

BDT currency, unit price, quantity and product IDs are sent. GA4 purchase includes `ecommerce.transaction_id` equal to the KINGDROPP order number. In Meta, browser Purchase `eventID` matches server CAPI Purchase `event_id` as `kingdropp-purchase:<orderNumber>`.

### Meta conversion eligibility
- COD: **order placed** counts as one Purchase for optimization. It does NOT prove the parcel was delivered or COD payment collected.
- Integrated online bKash: Purchase is eligible only once the order payment is PAID; mere payment initiation/failure is not Purchase.
- Outside-Dhaka manual bKash delivery-charge advance is **not an additional Purchase**.
- Browser refresh of an eligible success page uses localStorage to prevent repeat Purchase from the same browser.
- CAPI is **best-effort** after commit, with no durable outbox. Meta must deduplicate matching browser/server Purchase IDs; server retries outside the platform's dedup window could still be counted separately.

## Meta Pixel (browser) setup
1. Create/select **one dedicated KINGDROPP Meta dataset/Pixel** in Meta Events Manager.
2. In KINGDROPP Admin's Tracking/Marketing settings enable Meta Pixel and enter its **numeric Pixel ID**.
3. Keep GTM free of an additional Meta base Pixel or Purchase tag for that same Pixel. Browser Meta is owned by KINGDROPP code.
4. Use Meta **Test Events**, Meta Pixel Helper and network inspection to verify ViewContent, AddToCart, InitiateCheckout and Purchase with real product IDs and BDT amounts.
5. Connect the dataset to the intended Meta ad account, verify the store domain and configure any applicable domain/event settings in Meta Business Suite. Avoid using a Pixel from a different business/store.

## Meta server CAPI — opt-in
Add to the **new KINGDROPP Vercel project → Production environment**:
```dotenv
META_CAPI_ENABLED=false
META_PIXEL_ID=<same_numeric_pixel_id_as_in_admin>
META_CAPI_ACCESS_TOKEN=<private_Meta_Conversions_API_access_token>
META_CAPI_SITE_URL=https://kingdrop-delta.vercel.app
# Optional: only while testing
META_CAPI_TEST_EVENT_CODE=<Meta_Events_Manager_test_code>
# Optional override; verify supported version in Meta's current developer docs
META_GRAPH_API_VERSION=v27.0
```
Do **not** commit private tokens. Keep `META_CAPI_ENABLED=false` until the browser Pixel is correct and connected; then use `true` and an Events Manager Test Event code for a controlled test. Once the test is successful, remove the test code and redeploy production.

CAPI sends one `Purchase` envelope with its stable event ID, `action_source: website`, accurate `event_source_url`, BDT price/contents, and SHA-256 hashed normalized email/phone when present. No raw customer email or phone is sent in the payload. If Admin Pixel is disabled or doesn't equal META_PIXEL_ID, the server deliberately suppresses sending.

Test full checkout only with explicitly marked test orders and avoid contaminating live ad optimization with test events.

## GA4 via GTM
1. Create GA4 property for KINGDROPP, create a Web data stream, record **Measurement ID (G-...)**.
2. Create a GTM Web container **GTM-...** and put that container ID in KINGDROPP Admin Tracking settings (enable GTM). Do not install a second GTM snippet elsewhere.
3. Inside GTM, add one **Google tag** using the G-... Measurement ID and appropriate All Pages initialization.
4. Create GA4 Event tags with **Custom Event** triggers for `view_item`, `add_to_cart`, `begin_checkout` and `purchase`. Map the `ecommerce` object into GA4 ecommerce parameters. Use `ecommerce.transaction_id` for purchase. The app also emits `page_view`; avoid duplicate automatic page_view by disabling automatic page_view in the Google tag if routing page_view events from the dataLayer.
5. Use GTM **Preview/Tag Assistant** and GA4 **DebugView** to check each event. Publish GTM only after a clean single-purchase test.
6. Use GA4 ecommerce reporting for funnel/product performance; distinguish COD placement from collected revenue. Avoid firing a second `purchase` from other tags or booking/status pages.

## Conversion testing
- Check **Meta Test Events** for one Purchase with both **Browser** and **Server** delivery and matching `eventID`/`event_id` + `event_name`.
- Verify no duplicate Purchase upon success-page refresh or courier/delivery advance updates.
- Test BDT event value equals the recorded order total. GA4 purchase transaction_id equals the exact order number.
- Confirm event source URL uses **https://kingdrop-delta.vercel.app/checkout/success/<orderNumber>** while testing on Vercel.
- After custom-domain migration, update `META_CAPI_SITE_URL` and any GA4/Meta domain settings; the server and Pixel IDs need not change.
- Verify consent/privacy disclosures and applicable permission requirements before enabling advertising/analytics identifiers in production.

## Rollback and safety
Setting `META_CAPI_ENABLED=false` disables server dispatch without affecting orders. The Tracking settings can independently disable Meta Pixel and GTM. No database migrations. Checkout/payment failures always take priority over analytics: CAPI errors are logged without exposing access tokens and never roll back the order.

**Limitations:** Meta ad attribution, reported conversions and algorithmic optimization cannot be confirmed from code tests alone. Requires real Meta Events Manager, ads account, domain permissions, GTM and GA4 validation.
