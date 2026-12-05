# KINGDROPP — Telegram Order Management (new Vercel account)

The storefront is https://kingdrop-delta.vercel.app. Telegram order cards and admin/Telegram status changes already exist. This release restricts command buttons to explicit numeric Telegram user IDs, protects the webhook with a long secret, and reuses an existing order card on notification retries.

## 1. Create and secure a dedicated bot
1. Open Telegram **@BotFather**, send `/newbot` and copy the bot token privately.
2. Create a private KINGDROPP order management group (or use a private Telegram chat). Add the bot and give it permission to post messages.
3. Get the target chat numeric ID from Telegram's Bot API `getUpdates` before enabling the webhook. For groups it commonly starts with `-100`.
4. Obtain your own Telegram numeric user ID, and any trusted staff IDs, using a trusted `getUpdates` response or bot message. A username is **not** an ID.
5. Never send the bot token or webhook secret to a public chat or commit them to Git.

## 2. Vercel → Project → Settings → Environment Variables (Production)
- `KINGDROPP_TELEGRAM_ENABLED=true`
- `TELEGRAM_BOT_TOKEN=<private bot token>`
- `TELEGRAM_ORDER_CHAT_ID=<numeric private group chat ID>`
- `TELEGRAM_ALLOWED_USER_IDS=<comma-separated numeric personal Telegram user IDs>` **REQUIRED** for all order commands / action buttons.
- `TELEGRAM_WEBHOOK_SECRET=<random alphanumeric 32+ character string>`

On Windows generate a safe secret:

```bat
node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
```

## 3. Register webhook (after Production deployment)
After the deployment is Ready, register:

- URL: `https://kingdrop-delta.vercel.app/api/telegram/webhook`
- Secret token: the exact `TELEGRAM_WEBHOOK_SECRET` value in Vercel
- Allowed updates: `message`, `callback_query`

Use HTTPS POST to Telegram's `setWebhook` API with `url`, `secret_token`, `allowed_updates`. Keep the bot token out of shared screenshots, shell history and repository. Verify with Telegram `getWebhookInfo`.

## 4. Verify safely
- Send `/help` from an authorized personal Telegram account in the configured private chat; the bot should respond with its available commands.
- From a disallowed account in the same group, `/new` and action buttons should not change order statuses.
- Create **one labelled test COD order**. Check the Telegram order card shows the correct amount, customer details, and its status buttons. Verify that the order appears once in Admin.
- Change the test order status using Telegram; confirm Admin reflects the change and the original order card updates.
- Change status in Admin and confirm the same Telegram card updates.
- Repeat the notification dispatch only in an isolated test to confirm the existing stored message ID is reused. Concurrent first-time sends still require a durable outbox to guarantee exactly-once delivery.
- Confirm unauthenticated webhook HTTP POST requests return 401 and missing bot setup returns 503.
- Do not enable bKash, Resend or notification worker to use this Telegram integration.

## Activation and rollback
The integration remains disabled unless `KINGDROPP_TELEGRAM_ENABLED=true` and the bot token and chat ID are configured. All webhook controls require a configured user allowlist. To stop the bot, set `KINGDROPP_TELEGRAM_ENABLED=false` and redeploy; remove the webhook with `deleteWebhook` if retiring it.

No database migration is required. New feature branch should be tested before merging to `main`. Any merge into `main` may auto-deploy the live store.
