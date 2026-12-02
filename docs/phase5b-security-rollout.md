# KINGDROPP Phase 5B — checkout security rollout

## Safe rollout
All new controls are additive. No database migration is required.

1. Merge the code only after GitHub CI and Vercel preview succeed.
2. Confirm checkout still works with the new security toggle unset (legacy compatible).
3. In Upstash Redis, create a database and set these existing variables in Vercel Production:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
4. Enable `CHECKOUT_SECURITY_ENABLED=true` only **after** checking that the Redis configuration works and login/order tracking already use it successfully. Redeploy.
   - Active limits: 12 new checkout attempts/IP/10 minutes, 5 attempts/phone/hour.
   - Valid idempotent order replays return the previous order before rate limiting.
   - Missing/unavailable Redis while enabled -> HTTP 503/429 (fail closed), with no order created.
   - IP/phone identifiers are hashed before sending to the limiter.
5. Optional additional bot protection via Cloudflare Turnstile. Register the public storefront domain and configure BOTH:
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (public, build-time)
   - `TURNSTILE_SECRET_KEY` (private, server-side only)
   - `TURNSTILE_ALLOWED_HOSTNAME=kingdrop.vercel.app` (recommended; adjust for production custom domain)
   The widget will render on checkout if the public key is present. The server validates tokens via Cloudflare Siteverify. A partial key configuration fails closed (503) rather than giving a false sense of security. Redeploy after setting the keys.
6. Test COD inside Dhaka, COD outside Dhaka with bKash advance, and bKash full payment in the appropriate sandbox. Verify order idempotency, notifications, and stock accounting.
7. Test repeated suspicious attempts and verify HTTP 429 with Retry-After; confirm legitimate orders aren't blocked during normal traffic.
8. Confirm admin reviews, fraud history and generic admin mutations work from the same-origin admin UI, while cross-origin browser writes receive HTTP 403.

## Suspicious order signal
The checkout API adds a **manual-review note** for orders with at least three prior CANCELLED or FAILED_DELIVERY orders using that phone during the last 30 days. This does NOT accuse a person of fraud and does not block, cancel or adjust payment; the administrator should verify the customer before dispatch. Phone numbers may be recycled or shared.

## Rollback
If the active checkout limiter causes legitimate failures, temporarily set `CHECKOUT_SECURITY_ENABLED=false` in Vercel and redeploy. Keep Redis configured for existing auth and order-tracking routes; do not remove unrelated auth protection. Turnstile can be disabled only by removing BOTH site and secret keys, then redeploying. Never commit credentials or passwords to GitHub.

## Security considerations
Rate limiting depends on a trusted deployment proxy for client IP headers. Cloudflare Turnstile is verified server-side. The checkout API does not store challenge tokens on Order records and hashes them out of the idempotency fingerprint. Cloudflare tokens are single use and short lived; a completed request may still be replayed with its original request ID. If the first request failed after token validation, the customer may need to reset the challenge.

## Database
No Prisma schema change or SQL migration required for Phase 5B.
