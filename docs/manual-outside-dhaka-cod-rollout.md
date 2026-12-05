# KINGDROPP — COD outside Dhaka with manual delivery-charge advance

## Customer experience
- When online bKash is unavailable and COD is enabled, customers **inside and outside Dhaka** can submit a COD order.
- Outside-Dhaka checkout shows the current calculated delivery fee as an advance requirement, gives the bKash **Merchant number 01833672590**, and explains that the KINGDROPP team will contact the customer shortly to arrange and verify the payment.
- The order confirmation repeats these instructions. It calls the order **received / advance pending** until delivery advance is verified.
- No automatic bKash gateway is started. Payment is **not** recorded as paid merely because an order was submitted.
- The order appears in Admin and Telegram. The Telegram order card flags the pending delivery-charge advance and asks staff to contact the customer.
- Staff verify the external transaction and record the exact delivery-charge advance in the existing Admin → Order → Delivery Advance control with its transaction reference. Telegram order card refreshes.
- Once the advance is recorded, remaining amount is collected COD. The full order total is not charged twice.

## What doesn't change
- Inside-Dhaka COD and checkout prices.
- Existing integrated bKash advance behavior whenever bKash is actually available for the customer.
- Cart, inventory reservation, order idempotency, security checks and normal order notifications.
- There is no migration and no new environment variable.

## Local/production verification
1. Ensure **COD enabled** and bKash disabled (merchant gateway not configured). Refresh checkout and confirm public settings indicate codEnabled=true, bkashEnabled=false.
2. Inside Dhaka: order submits without a delivery advance.
3. Outside Dhaka: order submits as COD, without gateway redirect; current configured delivery charge is shown as advance required, Merchant 01833672590 and team follow-up message appear.
4. Confirm server order is PENDING payment, deliveryAdvancePaid=0, original total/stock/coupon rules remain unchanged.
5. Check success page says Advance Pending, shows the merchant number and does **not** show the unavailable online bKash pay button.
6. Check Telegram receives a single order and flags pending advance with merchant number.
7. In Admin, verify external payment independently; record full delivery fee as delivery advance with transaction ID/reference. Confirm remaining COD is reduced by the recorded advance and Telegram card updates.
8. Test failed / invalid advance attempts and verify they are not recorded as paid.
9. Verify back button, repeated checkout submission, and refresh do not create duplicate orders.
10. Keep contact/merchant details current if the bKash merchant account changes; currently number is defined in src/lib/manual-delivery-advance.ts.

## Rollback
Revert the feature commit to return to the old outside-Dhaka bKash-required behavior. It is safe for existing placed orders; do not delete them.

**Caution:** The merchant number belongs to the store operator and has been supplied by the user; the app does not verify receipt of the payment. Staff must confirm funds before dispatching goods.
