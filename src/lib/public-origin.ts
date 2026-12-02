import { NextRequest } from 'next/server'

/**
 * Resolves the PUBLIC origin that gets encoded into QR images.
 *
 * Owner-reported bug: QRs encoded `http://localhost:3000/?scan=...` because
 * behind gateways/previews `req.url` (and sometimes the Host header) carries
 * the server-internal address. A phone scanning such a QR can never reach
 * localhost, so scanning simply did nothing.
 *
 * Priority order (first valid wins):
 *  1. `clientOrigin` - `window.location.origin` captured by the calling
 *     browser and passed as `?origin=`. This is EXACTLY the host the visitor
 *     is actually on, so it is always scannable from their phone.
 *  2. `x-forwarded-proto` + `x-forwarded-host` / `host` headers (set by the
 *     public gateway) when they do not point at a local address.
 *  3. `req.url` origin as a last resort.
 */
export function resolvePublicOrigin(req: NextRequest, clientOrigin?: string | null): string {
  if (clientOrigin) {
    try {
      const u = new URL(clientOrigin)
      if (u.protocol === 'http:' || u.protocol === 'https:') return u.origin
    } catch {
      // fall through to request-derived origins
    }
  }
  const proto = req.headers.get('x-forwarded-proto')
  const forwardedHost = req.headers.get('x-forwarded-host')
  const host = forwardedHost ?? req.headers.get('host')
  const isLocal = (h: string) => /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?$/i.test(h)
  if (host && !isLocal(host)) {
    return `${proto && proto !== '' ? proto.split(',')[0].trim() : 'https'}://${host}`
  }
  return new URL(req.url).origin
}

/** Canonical scan URL for an opaque QR token. */
export function buildScanUrl(origin: string, rawToken: string): string {
  return `${origin}/?scan=${rawToken}`
}
