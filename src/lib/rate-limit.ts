/** In-memory rate limiter (per-instance). Good enough for single-node sandbox; use Redis in multi-node prod. */
type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

// periodic cleanup to avoid memory growth
let lastSweep = Date.now()
function sweep() {
  const now = Date.now()
  if (now - lastSweep < 60_000) return
  lastSweep = now
  for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k)
}

export interface RateResult {
  ok: boolean
  remaining: number
  retryAfterSec: number
}

export function rateLimit(key: string, limit: number, windowMs: number): RateResult {
  sweep()
  const now = Date.now()
  const b = buckets.get(key)
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true, remaining: limit - 1, retryAfterSec: 0 }
  }
  if (b.count >= limit) {
    return { ok: false, remaining: 0, retryAfterSec: Math.ceil((b.resetAt - now) / 1000) }
  }
  b.count++
  return { ok: true, remaining: limit - b.count, retryAfterSec: 0 }
}

export function clientKey(req: NextRequestLike, scope: string): string {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'local'
  return `${scope}:${ip}`
}

interface NextRequestLike {
  headers: Headers
}
