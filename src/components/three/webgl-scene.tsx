'use client'

/**
 * Code-split loader for the WebGL hero scene. The three.js bundle is only
 * fetched after hydration, and a CSS fallback keeps the layout stable while
 * it streams in (or if it ever fails).
 */

import dynamic from 'next/dynamic'
import { useDeviceStore } from '@/store/device-store'

const QrHero3D = dynamic(() => import('./qr-hero-3d'), {
  ssr: false,
  loading: () => (
    <div
      aria-hidden="true"
      className="h-full w-full"
      style={{
        background:
          'radial-gradient(42rem 28rem at 50% 45%, rgba(20,217,194,0.12), transparent 62%)',
      }}
    />
  ),
})

/**
 * Client-only WebGL entry. `lite` is auto-derived from the device store so
 * phones render the trimmed rig without callers having to know.
 */
export default function WebGlScene({ className, forceLite }: { className?: string; forceLite?: boolean }) {
  const isMobile = useDeviceStore((s) => s.isMobile)
  return <QrHero3D lite={forceLite ?? isMobile} className={className} />
}
