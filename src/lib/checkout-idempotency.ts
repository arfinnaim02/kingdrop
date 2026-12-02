import { createHash } from "node:crypto";

/** Store only a fingerprint of the validated checkout request. */
export function checkoutRequestFingerprint(input: unknown): string {
  return createHash("sha256").update(JSON.stringify(input)).digest("hex");
}

/** A retry must carry the original request AND the original customer phone. */
export function isSameCheckoutRequest(
  original: { phone: string; checkoutRequestHash: string | null },
  retry: { phone: string; hash: string },
): boolean {
  return original.phone === retry.phone && original.checkoutRequestHash === retry.hash;
}
