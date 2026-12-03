import { describe, expect, it } from "vitest";
import { telegramUserAllowed, telegramWebhookSecretValid } from "../src/lib/telegram-access";

describe("KINGDROPP Telegram order-control access", () => {
  it("rejects missing or empty operator allowlists", () => {
    expect(telegramUserAllowed(12345, undefined)).toBe(false);
    expect(telegramUserAllowed(12345, "")).toBe(false);
  });
  it("allows only exact numeric Telegram IDs", () => {
    expect(telegramUserAllowed(12345, " 12345 , 67890 ")).toBe(true);
    expect(telegramUserAllowed(123, "12345")).toBe(false);
    expect(telegramUserAllowed(undefined, "12345")).toBe(false);
    expect(telegramUserAllowed(12345, "@username, not-an-id")).toBe(false);
  });
  it("rejects missing or incorrect webhook secrets", () => {
    const secret = "this_is_a_secure_secret_32";
    expect(telegramWebhookSecretValid(secret, secret)).toBe(true);
    expect(telegramWebhookSecretValid(secret, "wrong")).toBe(false);
    expect(telegramWebhookSecretValid("", secret)).toBe(false);
    expect(telegramWebhookSecretValid("short", "short")).toBe(false);
  });
});
