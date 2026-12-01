import { NextRequest } from 'next/server'
import QRCode from 'qrcode'
import { db } from '@/lib/db'
import { ok } from '@/lib/api'
import { sha256, decrypt } from '@/lib/crypto'

/**
 * COMPANY CARD — printed on every real QRSafe tag paper insert and used for
 * the always-real homepage demo QR. Scanning it with any phone camera opens
 * a scannable action (site / contact card), proving the QR pipeline is live.
 */
const COMPANY = {
  name: 'QRSafe',
  tagline: 'Smart QR identity for everything you carry',
  site: 'qrsafe.in',
  email: 'support@qrsafe.in',
  madeIn: 'Made in India',
}

function companyVCard(origin: string): string {
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${COMPANY.name}`,
    `FN:${COMPANY.name} - Smart QR Identity`,
    `ORG:${COMPANY.name}`,
    `URL:${origin}`,
    `EMAIL:${COMPANY.email}`,
    `NOTE:${COMPANY.tagline}. Scan-powered lost & found, family safety and emergency ID.`,
    'END:VCARD',
  ].join('\n')
}

/**
 * Resolves the PUBLIC origin that should be encoded into generated QRs.
 *
 * The QR must open on the SCANNER'S phone, so it has to carry the exact
 * host the visitor is browsing (the public preview/deployment URL) — never
 * the server-internal origin (`http://localhost:3000` behind the gateway),
 * which is unreachable from other devices. The client sends its own
 * `window.location.origin` as `?origin=`, and we accept it only when it is
 * a well-formed absolute http(s) URL.
 */
function resolvePublicOrigin(req: NextRequest): string {
  const supplied = req.nextUrl.searchParams.get('origin')
  if (supplied) {
    try {
      const u = new URL(supplied)
      if (u.protocol === 'http:' || u.protocol === 'https:') return u.origin
    } catch {
      // fall through to request origin
    }
  }
  // Header-based fallbacks cover proxied deployments where req.url is local.
  const proto = req.headers.get('x-forwarded-proto')
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  if (proto && host) return `${proto}://${host}`
  return new URL(req.url).origin
}

/**
 * Provides a REAL, functional demo QR for the homepage demonstration.
 *
 * 1. Preferred: the seeded DEMO_IDENTITY - encodes {publicOrigin}/?scan=<token>
 *    so scanning it genuinely opens the public scan experience on the
 *    scanner's own device (works from the visitor's phone, not just localhost).
 * 2. Fallback (always available): a genuine company card QR (vCard with the
 *    QRSafe company details) so the homepage never shows a fake pattern.
 */
export async function GET(req: NextRequest) {
  const origin = resolvePublicOrigin(req)

  const demo = await db.qrIdentity.findFirst({ where: { name: 'DEMO_IDENTITY' } })
  if (demo) {
    let rawToken = ''
    try {
      // encToken is AES-256-GCM (iv.tag.cipher) - decrypt, never decode.
      rawToken = decrypt(demo.encToken)
    } catch {
      rawToken = ''
    }
    if (rawToken) {
      const scanUrl = `${origin}/?scan=${rawToken}`
      const png = await QRCode.toDataURL(scanUrl, {
        width: 640,
        margin: 1,
        color: { dark: '#101B2B', light: '#FFFFFF' },
        errorCorrectionLevel: 'M',
      })
      const svg = await QRCode.toString(scanUrl, { type: 'svg', margin: 1, color: { dark: '#101B2B', light: '#FFFFFF' } })
      return ok({
        available: true,
        mode: 'demo-scan' as const,
        scanUrl,
        token: rawToken,
        png,
        svg,
        profile: {
          publicName: 'Sample Identity',
          category: 'bag',
          instructions: 'This is a live demonstration. You are seeing exactly what a finder would see.',
        },
        ref: demo.ref,
        _lookupHint: sha256(rawToken).slice(0, 8),
      })
    }
  }

  // Company card fallback - a REAL scannable QR encoding QRSafe's details.
  const vcard = companyVCard(origin)
  const png = await QRCode.toDataURL(vcard, {
    width: 640,
    margin: 1,
    color: { dark: '#101B2B', light: '#FFFFFF' },
    errorCorrectionLevel: 'M',
  })
  const svg = await QRCode.toString(vcard, { type: 'svg', margin: 1, color: { dark: '#101B2B', light: '#FFFFFF' } })
  return ok({
    available: true,
    mode: 'company' as const,
    scanUrl: origin,
    png,
    svg,
    company: COMPANY,
    profile: {
      publicName: COMPANY.name,
      category: 'company card',
      instructions: 'Scan with any phone camera to save QRSafe contact details instantly.',
    },
  })
}
