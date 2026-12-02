import { NextRequest } from 'next/server'
import QRCode from 'qrcode'
import { db } from '@/lib/db'
import { fail, requireUser } from '@/lib/api'
import { decrypt } from '@/lib/crypto'
import { buildScanUrl, resolvePublicOrigin } from '@/lib/public-origin'

/**
 * QR image download (PNG / SVG) for the OWNER only.
 * Raw bearer token is decrypted server-side and never logged.
 * URL encodes {origin}/?scan=<token> so real phones open the scan page.
 * The public origin is resolved via src/lib/public-origin.ts (client-supplied
 * origin first, proxy headers second, req.url last) so a QR can NEVER encode
 * a localhost address again.
 */

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const id = (await params).id
  const qr = await db.qrIdentity.findUnique({ where: { id } })
  if (!qr || qr.ownerId !== user.id) return fail('QR identity not found', 404)
  if (qr.status === 'REVOKED') return fail('This identity is revoked - the QR no longer resolves.', 400)

  const rawToken = decrypt(qr.encToken)
  // The BROWSER sends its own window.location.origin (?origin=) via
  // authDownload - that is the host the owner is actually browsing, so the
  // encoded URL is guaranteed scannable from any phone (never localhost).
  const clientOrigin = new URL(req.url).searchParams.get('origin')
  const origin = resolvePublicOrigin(req, clientOrigin)
  const scanUrl = buildScanUrl(origin, rawToken)
  const format = new URL(req.url).searchParams.get('format') === 'svg' ? 'svg' : 'png'
  const label = qr.publicName || qr.name

  try {
    if (format === 'svg') {
      const svg = await QRCode.toString(scanUrl, {
        type: 'svg',
        margin: 2,
        color: { dark: '#101B2B', light: '#FFFFFF' },
        width: 512,
      })
      return new Response(svg, {
        headers: {
          'Content-Type': 'image/svg+xml',
          'Content-Disposition': `attachment; filename="qrsafe-${qr.ref}.svg"`,
        },
      })
    }
    const png = await QRCode.toBuffer(scanUrl, {
      width: 1024,
      margin: 2,
      color: { dark: '#101B2B', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
    return new Response(new Uint8Array(png), {
      headers: {
        'Content-Type': 'image/png',
        'Content-Disposition': `attachment; filename="qrsafe-${qr.ref}.png"`,
      },
    })
  } catch {
    return fail('Could not generate the QR image', 500)
  }
}

void QRCode
