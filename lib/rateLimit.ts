// lib/rateLimit.ts — server only.
// Fixed-window rate limiter kept in process memory. Enough for a single Node
// process (PM2 fork mode). With several instances, each one keeps its own
// counters; put a shared store (e.g. Redis) behind this API in that case.

type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()
let lastSweep = 0

function sweep(now: number) {
  if (now - lastSweep < 60_000) return
  lastSweep = now
  for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key)
}

/**
 * Counts one hit for `key`. Returns { ok: false, retryAfter } once `limit`
 * hits happened inside `windowMs`.
 */
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now()
  sweep(now)
  const bucket = buckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true as const, retryAfter: 0 }
  }
  if (bucket.count >= limit) {
    return { ok: false as const, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) }
  }
  bucket.count += 1
  return { ok: true as const, retryAfter: 0 }
}

/** Client IP as seen by the first trusted proxy (Nginx / Cloudflare Tunnel set these). */
export function clientIp(request: Request) {
  const h = request.headers
  return (h.get('cf-connecting-ip') || h.get('x-real-ip') || h.get('x-forwarded-for')?.split(',')[0] || 'unknown').trim()
}

/** Test helper. */
export function resetRateLimits() {
  buckets.clear()
}
