import { NextRequest } from 'next/server'
import QRCode from 'qrcode'
import { db } from '@/lib/db'
import { fail, requireUser } from '@/lib/api'
import { decrypt } from '@/lib/crypto'

/**
 * QR image download (PNG / SVG) for the OWNER only.
 * Raw bearer token is decrypted server-side and never logged.
 * URL encodes {origin}/?scan=<token> so real phones open the scan page.
 */
/**
 * Resolves the PUBLIC origin that gets encoded into the QR image.
 *
 * Owner-reported bug: downloaded QRs encoded `http://localhost:3000/?scan=…`
 * because behind the gateway `req.url` carries the server-internal host.
 * A phone scanning such a QR can never reach localhost. We therefore prefer
 * the proxy headers (x-forwarded-proto / x-forwarded-host set by the public
 * gateway) and only fall back to req.url when they are missing or local.
 */
function resolvePublicOrigin(req: NextRequest): string {
  const proto = req.headers.get('x-forwarded-proto')
  const forwardedHost = req.headers.get('x-forwarded-host')
  const host = forwardedHost ?? req.headers.get('host')
  const isLocal = (h: string) => /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?$/i.test(h)
  if (host && !isLocal(host)) {
    return `${proto && proto !== '' ? proto.split(',')[0].trim() : 'https'}://${host}`
  }
  return new URL(req.url).origin
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireUser(req)
  if (error) return error
  const id = (await params).id
  const qr = await db.qrIdentity.findUnique({ where: { id } })
  if (!qr || qr.ownerId !== user.id) return fail('QR identity not found', 404)
  if (qr.status === 'REVOKED') return fail('This identity is revoked - the QR no longer resolves.', 400)

  const rawToken = decrypt(qr.encToken)
  const origin = resolvePublicOrigin(req)
  const scanUrl = `${origin}/?scan=${rawToken}`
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
