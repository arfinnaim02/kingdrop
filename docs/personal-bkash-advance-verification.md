# KINGDROPP — personal bKash Send Money advance verification

## Customer-facing policy

- Outside-Dhaka COD orders can be placed even while online bKash is disabled.
- The **delivery charge only** must be sent in advance to the personal bKash number **01726006111** using **Send Money**. This is not the earlier merchant account.
- Customer should enter **their checkout full name** as the bKash **Reference** for faster reconciliation and keep their **TrxID**.
- The KINGDROPP team contacts the customer shortly to discuss payment and verify receipt. An order submission does **not** confirm payment.
- The remaining order balance is due on delivery. For Dhaka, regular COD remains unchanged.

## Admin verification workflow

1. Open the outside-Dhaka order in Admin → Orders.
2. Contact customer and request **TrxID**, payer information, and amount.
3. Independently inspect the business-controlled **personal bKash account transaction history**. Match amount, TrxID, and the customer's name in the payment reference. **Never rely on a screenshot or customer statement alone.**
4. Enter the verified **TrxID** in the admin delivery advance form. The amount must equal the full delivery charge.
5. Tick the explicit confirmation that the payment was checked. Save. The server rejects a missing/invalid TrxID, missing confirmation, or reuse of a TrxID already recorded on another order (best-effort duplicate query). Existing permission checks apply.
6. Confirm remaining COD = total - advance; the Telegram order card refreshes with payment status and TrxID.
7. Steadfast courier booking from both Admin and Telegram is refused until the outside-Dhaka COD delivery charge is fully recorded as paid. The order can be received and managed before this.

If a payment is reversed, admin can clear the advance by recording zero, subject to existing shipment-lock rules. Admin activity logs record receipt confirmation.

## Limitations

- **No direct payment provider API integration** exists for this personal bKash number. The application cannot independently determine whether money was sent or received; staff verification is mandatory.
- TrxID duplicate lookup does not provide a guaranteed uniqueness constraint under concurrent requests. A database-level unique constraint or dedicated payment receipt table would be needed for a stronger guarantee.
- Existing previously recorded manual advances without a TrxID are not automatically invalidated or modified.
- No new environment variables or Prisma migrations. The number is maintained in `src/lib/manual-delivery-advance.ts`.

## Verification checklist

1. Check checkout text and success page show `01726006111`, **personal Send Money**, and **customer name as Reference**; old merchant number should no longer appear on these views.
2. Order outside Dhaka with COD and bKash gateway off; confirm success, advance unpaid, Telegram warning.
3. Open Admin and attempt to save paid amount with no TrxID or without checking receipt: server must reject.
4. Enter a valid verified TrxID and confirm saving; the audit log should reflect admin verification; Telegram card should refresh.
5. Use the same TrxID on a second order: rejected.
6. Attempt Steadfast booking before verification: rejected. After verification: permitted when other booking requirements are met.
7. Dhaka COD order remains unchanged.

Test in a safe environment; test payments and shipping must not be mistaken for real customer payments.
