'use client'

import { useEffect, useState } from 'react'
import { QrPattern } from './qr-pattern'
import { cn } from '@/lib/utils'

export interface DemoQrData {
  available?: boolean
  mode?: 'demo-scan' | 'company'
  png?: string
  svg?: string
  token?: string
  scanUrl?: string
  company?: { name: string; tagline: string; site: string; email: string; madeIn: string }
  profile?: { publicName?: string; category?: string; instructions?: string }
  ref?: string
}

/**
 * Module-level one-shot fetch shared by EVERY homepage QR surface (hero tag
 * card, feature launchpad tile, final CTA, lost-found demo). Previously each
 * surface fetched `/api/public/demo-qr` independently - 3-4 identical
 * requests per page load. One request now serves them all.
 */
let demoQrPromise: Promise<DemoQrData | null> | null = null

function fetchDemoQr(): Promise<DemoQrData | null> {
  if (!demoQrPromise) {
    demoQrPromise = fetch(`/api/public/demo-qr?origin=${encodeURIComponent(window.location.origin)}`)
      .then((r) => r.json())
      .then((j) => {
        if (!j?.ok) return null
        const d = j.data as DemoQrData
        // Belt & braces: rebuild the scan URL from the visitor's origin so a
        // stale/cached payload can never advertise localhost.
        if (d.token) {
          d.scanUrl = `${window.location.origin}/?scan=${d.token}`
        }
        return d
      })
      .catch(() => null)
  }
  return demoQrPromise
}

/**
 * Live demo QR payload shared by every homepage QR surface. Returns a REAL
 * scannable QR (demo scan identity when seeded, otherwise the QRSafe company
 * card) so the site never shows a decorative fake pattern.
 *
 * The visitor's own `window.location.origin` is sent to the API so the
 * encoded URL always points at the host the visitor is actually browsing —
 * scanning the QR from a phone opens the PUBLIC site, never localhost.
 */
export function useDemoQr(): { data: DemoQrData | null; png: string | null } {
  const [data, setData] = useState<DemoQrData | null>(null)

  useEffect(() => {
    let alive = true
    fetchDemoQr().then((d) => {
      if (alive && d) setData(d)
    })
    return () => {
      alive = false
    }
  }, [])

  const png = data?.available && data.png ? data.png : null
  return { data, png }
}

/** Current page origin (client only) - used for "copy link" affordances. */
export function currentOrigin(): string {
  return typeof window === 'undefined' ? '' : window.location.origin
}

/**
 * Real QR image with graceful placeholder fallback. Renders crisp PNG from
 * the API; falls back to the deterministic pattern only if the fetch fails.
 * Classes are merged with cn() so caller sizing (h-28 w-28 etc.) reliably
 * wins over the base h-auto w-full instead of depending on CSS order.
 */
export function RealQrImage({
  png,
  className,
  label = 'Live QRSafe demo QR code',
}: {
  png: string | null
  className?: string
  label?: string
}) {
  if (png) {
    return (
      <img
        src={png}
        alt={label}
        className={cn('block h-auto w-full', className)}
      />
    )
  }
  return <QrPattern seed="qrsafe-live" className={className} label={label} />
}
