import { createHash } from "node:crypto";
import { strictRateLimit, requestIp } from "@/lib/security/rate-limit";

export const checkoutRatePolicy = {
  perIp: { limit: 12, windowMs: 10 * 60_000 },
  perPhone: { limit: 5, windowMs: 60 * 60_000 },
} as const;

function anonymize(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function checkoutProtectionConfigured(env: Record<string, string | undefined> = process.env) {
  return Boolean(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN);
}

export function turnstileConfiguration(env: Record<string, string | undefined> = process.env) {
  const site = env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
  const secret = env.TURNSTILE_SECRET_KEY?.trim() ?? "";
  return { enabled: Boolean(site && secret), invalid: Boolean(site) !== Boolean(secret) };
}

export async function throttleCheckout(request: Request, phone: string) {
  if (process.env.CHECKOUT_SECURITY_ENABLED !== "true") {
    return { allowed: true, retryAfter: 0, unavailable: false };
  }
  if (process.env.NODE_ENV === "production" && !checkoutProtectionConfigured()) {
    console.error("Checkout requires a configured distributed rate limiter.");
    return { allowed: false, retryAfter: 60, unavailable: true };
  }

  const ip = requestIp(request);
  const ipResult = await strictRateLimit(
    `checkout:ip:${anonymize(ip)}`,
    checkoutRatePolicy.perIp.limit,
    checkoutRatePolicy.perIp.windowMs,
  );
  if (!ipResult.allowed) return { ...ipResult, unavailable: false };
  const phoneResult = await strictRateLimit(
    `checkout:phone:${anonymize(phone)}`,
    checkoutRatePolicy.perPhone.limit,
    checkoutRatePolicy.perPhone.windowMs,
  );
  return { ...phoneResult, unavailable: false };
}

export async function verifyCheckoutTurnstile(token: string, request: Request) {
  const config = turnstileConfiguration();
  if (config.invalid) return { ok: false, unavailable: true };
  if (!config.enabled) return { ok: true, unavailable: false };
  if (!token || token.length > 2048) return { ok: false, unavailable: false };

  try {
    const body = new URLSearchParams({
      secret: process.env.TURNSTILE_SECRET_KEY!,
      response: token,
      remoteip: requestIp(request),
    });
    const result = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body,
        cache: "no-store",
        signal: AbortSignal.timeout(6_000),
      },
    );
    if (!result.ok) return { ok: false, unavailable: true };
    const data = await result.json() as { success?: boolean; hostname?: string };
    // When deployed on Vercel the widget hostname must agree with the configured storefront.
    const allowed = process.env.TURNSTILE_ALLOWED_HOSTNAME?.trim().toLowerCase();
    if (allowed && data.hostname?.toLowerCase() !== allowed) return { ok: false, unavailable: false };
    return { ok: data.success === true, unavailable: false };
  } catch {
    console.error("Turnstile verification service unavailable.");
    return { ok: false, unavailable: true };
  }
}
