import { NextRequest } from 'next/server'
import QRCode from 'qrcode'
import { db } from '@/lib/db'
import { ok } from '@/lib/api'
import { sha256, decrypt } from '@/lib/crypto'

/**
 * Provides a REAL, functional demo QR for the homepage demonstration.
 * Encodes {origin}/?scan=<demo-token> so scanning it genuinely opens the
 * public scan experience for the sample identity. Clearly labelled demo data.
 */
export async function GET(req: NextRequest) {
  const origin = new URL(req.url).origin
  const demo = await db.qrIdentity.findFirst({ where: { name: 'DEMO_IDENTITY' } })
  if (!demo) return ok({ available: false })

  let rawToken = ''
  try {
    // encToken is AES-256-GCM (iv.tag.cipher) - decrypt, never decode.
    rawToken = decrypt(demo.encToken)
  } catch {
    return ok({ available: false })
  }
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
