# Phase 5A — Checkout idempotency rollout

## Verified starting point

The checkout API already uses a serializable transaction and guarded stock decrements. Do not replace these safeguards.

## Safe deployment sequence

1. Back up the KINGDROPP Neon database / verify recovery point.
2. Pull `main` (the migration-only PR is merged first).
3. Verify `DATABASE_URL` targets **KINGDROPP**, not GameOn Garb.
4. Run `npx prisma migrate status` followed by `npx prisma migrate deploy`. Confirm `20261202123000_checkout_idempotency` was applied.
5. Only **after** the migration succeeds, merge the Phase 5A application PR.
6. Run `npm ci`, `npx prisma generate`, `npm run typecheck`, `npm test`, `npm run build` in a compatible environment, and confirm Vercel deployment succeeds.
7. Smoke-test COD and bKash orders in the correct test/sandbox environment.

## Manual acceptance tests

- Submit one COD order; confirm one order ID and one inventory debit.
- Replay the identical request ID/payload; expect HTTP 200 with the *same* order number and no second inventory debit or notification.
- Reuse the request ID with changed payload; expect HTTP 409, no order creation.
- Retry a request after a simulated connection loss; expect the original order to be returned.
- Parallel checkout requests for the final stock unit must not both succeed.
- Confirm bKash still starts a payment against the existing saved order.
- Verify cancellation/recovery does not restore inventory twice.

## Notes

- The browser stores only a SHA-256 payload fingerprint and a random UUID in sessionStorage; no customer details or cart contents are stored in the retry record.
- Checkout API lookup only accepts the exact original request fingerprint and phone; the response resets the authenticated order-access cookie.
- The idempotency migration does not delete existing orders; its nullable fields allow historical orders to remain unchanged.
- Do not use `prisma db push` or `prisma migrate reset` on production.
