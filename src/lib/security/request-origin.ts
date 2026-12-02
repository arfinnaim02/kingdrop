/** Reject cross-origin browser mutations using cookies as credentials. */
export function isAllowedMutationOrigin(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") return false;
  const origin = request.headers.get("origin");
  if (!origin) return true; // Native clients do not always send Origin.
  try {
    const requestUrl = new URL(request.url);
    const supplied = new URL(origin);
    return supplied.origin === requestUrl.origin;
  } catch {
    return false;
  }
}
