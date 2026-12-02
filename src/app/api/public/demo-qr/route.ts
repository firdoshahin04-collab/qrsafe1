import { NextRequest } from 'next/server'
import QRCode from 'qrcode'
import { db } from '@/lib/db'
import { ok } from '@/lib/api'
import { sha256, decrypt } from '@/lib/crypto'
import { buildScanUrl, resolvePublicOrigin } from '@/lib/public-origin'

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
 * Provides a REAL, functional demo QR for the homepage demonstration.
 *
 * 1. Preferred: the seeded DEMO_IDENTITY - encodes {publicOrigin}/?scan=<token>
 *    so scanning it genuinely opens the public scan experience on the
 *    scanner's own device (works from the visitor's phone, not just localhost).
 * 2. Fallback (always available): a genuine company card QR (vCard with the
 *    QRSafe company details) so the homepage never shows a fake pattern.
 */
export async function GET(req: NextRequest) {
  // Client-supplied origin first (shared helper) so the encoded URL is always
  // the host the visitor is actually browsing - never localhost.
  const origin = resolvePublicOrigin(req, req.nextUrl.searchParams.get('origin'))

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
      const scanUrl = buildScanUrl(origin, rawToken)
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
