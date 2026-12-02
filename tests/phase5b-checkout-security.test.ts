import { describe, expect, it, vi, afterEach } from "vitest";
import { isAllowedMutationOrigin } from "../src/lib/security/request-origin";
import { checkoutProtectionConfigured, checkoutRatePolicy, turnstileConfiguration, throttleCheckout, verifyCheckoutTurnstile } from "../src/lib/security/checkout-protection";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Phase 5B admin mutation CSRF protections", () => {
  const url = "https://kingdrop.vercel.app/api/admin/products";
  it("allows same-origin browser requests", () => {
    expect(isAllowedMutationOrigin(new Request(url, { headers: { origin: "https://kingdrop.vercel.app", "sec-fetch-site": "same-origin" } }))).toBe(true);
  });
  it("rejects external origins and cross-site fetch metadata", () => {
    expect(isAllowedMutationOrigin(new Request(url, { headers: { origin: "https://attacker.example" } }))).toBe(false);
    expect(isAllowedMutationOrigin(new Request(url, { headers: { origin: "https://kingdrop.vercel.app", "sec-fetch-site": "cross-site" } }))).toBe(false);
  });
  it("does not reject native clients solely for omitting Origin", () => {
    expect(isAllowedMutationOrigin(new Request(url))).toBe(true);
  });
});

describe("Phase 5B checkout protections", () => {
  it("detects partial Turnstile configuration", () => {
    expect(turnstileConfiguration({ NEXT_PUBLIC_TURNSTILE_SITE_KEY: "public-key" })).toEqual({ enabled: false, invalid: true });
    expect(turnstileConfiguration({ NEXT_PUBLIC_TURNSTILE_SITE_KEY: "public-key", TURNSTILE_SECRET_KEY: "secret-key" })).toEqual({ enabled: true, invalid: false });
    expect(turnstileConfiguration({})).toEqual({ enabled: false, invalid: false });
  });
  it("recognizes distributed-limiter credentials and documented limits", () => {
    expect(checkoutProtectionConfigured({})).toBe(false);
    expect(checkoutProtectionConfigured({ UPSTASH_REDIS_REST_URL: "https://example.com", UPSTASH_REDIS_REST_TOKEN: "secret" })).toBe(true);
    expect(checkoutRatePolicy.perIp.limit).toBe(12);
    expect(checkoutRatePolicy.perPhone.limit).toBe(5);
  });
  it("stages rate limiting without blocking existing checkout by default", async () => {
    vi.stubEnv("CHECKOUT_SECURITY_ENABLED", "");
    expect((await throttleCheckout(new Request("https://kingdrop.vercel.app/api/orders"), "01712345678")).allowed).toBe(true);
  });
  it("fails closed when enabled in production without distributed credentials", async () => {
    vi.stubEnv("CHECKOUT_SECURITY_ENABLED", "true");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    await expect(throttleCheckout(new Request("https://kingdrop.vercel.app/api/orders"), "01712345678")).resolves.toMatchObject({ allowed: false, unavailable: true });
  });
  it("rejects missing Turnstile proof when a secret and site key are configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    expect(await verifyCheckoutTurnstile("", new Request("https://kingdrop.vercel.app/api/orders"))).toMatchObject({ ok: false });
  });
});
