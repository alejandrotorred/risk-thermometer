// [CODE] Small helpers for limiting how often one visitor can call an API route.
// No React, no database, so Node tests them directly (lib/rate-limit.test.mts).

/** The visitor's IP. Vercel sets x-vercel-forwarded-for and x-real-ip itself (a visitor cannot
 * choose them). The left-most x-forwarded-for value CAN be typed by the visitor, so it is only the
 * last resort (local runs), and then its right-most entry, the one added by the nearest proxy. */
export function clientIp(request: Request): string {
  return request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")?.trim()
    || request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim()
    || "local";
}

/** A fixed-window counter kept in the server's memory: at most `limit` calls per `windowMs` per key.
 * Each server instance has its own memory, so this is a best-effort brake against floods, not an
 * exact global limit. Keys live only in memory for one window and are never written anywhere. */
export function createLimiter(limit: number, windowMs: number, maxKeys = 10_000) {
  const hits = new Map<string, { count: number; start: number }>();
  return function allow(key: string, now = Date.now()): boolean {
    const entry = hits.get(key);
    if (!entry || now - entry.start >= windowMs) {
      if (hits.size >= maxKeys) {
        for (const [k, e] of hits) if (now - e.start >= windowMs) hits.delete(k);
        if (hits.size >= maxKeys) hits.clear(); // still full: start over rather than grow forever
      }
      hits.set(key, { count: 1, start: now });
      return true;
    }
    entry.count += 1;
    return entry.count <= limit;
  };
}
