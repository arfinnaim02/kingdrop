/** Explicitly authorize Telegram order-control users; never trust group membership alone. */
export function telegramUserAllowed(
  userId: number | string | undefined,
  allowlist: string | undefined,
): boolean {
  if (userId == null || !/^\d+$/.test(String(userId))) return false;
  const ids = (allowlist ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => /^\d+$/.test(id));
  // Fail closed until the operator configures real Telegram numeric user IDs.
  return ids.length > 0 && ids.includes(String(userId));
}

/** A Telegram webhook must carry the secret token configured in setWebhook. */
export function telegramWebhookSecretValid(
  configured: string | undefined,
  provided: string | null,
): boolean {
  return Boolean(configured && configured.length >= 16 && provided === configured);
}
