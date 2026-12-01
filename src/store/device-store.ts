'use client'

import { create } from 'zustand'

export type DeviceKind = 'mobile' | 'tablet' | 'desktop'

interface DeviceState {
  /** Auto-detected device class. Defaults to desktop for SSR safety. */
  device: DeviceKind
  /** True for phones (used to trim heavy effects and resize overlays). */
  isMobile: boolean
  /** True once a real client measurement has happened (not the SSR default). */
  ready: boolean
  setDevice: (device: DeviceKind) => void
}

/**
 * Reads the device kind that the pre-paint boot script (layout.tsx
 * fx-device-boot) wrote onto <html data-device>. Falls back to desktop so
 * SSR output stays deterministic.
 */
function bootDevice(): DeviceKind {
  if (typeof window === 'undefined') return 'desktop'
  const d = document.documentElement.dataset.device
  return d === 'mobile' || d === 'tablet' ? d : 'desktop'
}

/**
 * Device auto-detection store.
 *
 * The site "recognises" the visitor's device BEFORE first paint (boot script
 * in layout.tsx -> <html data-device="...">) and exposes it so every view can
 * optimise itself: lighter glass and fewer ambient effects on phones, full
 * cinematic 3D on desktop. The initial store value therefore reflects the
 * real device on the very first client render (no tilt-then-flatten flash).
 */
export const useDeviceStore = create<DeviceState>()((set) => ({
  device: bootDevice(),
  isMobile: bootDevice() === 'mobile',
  ready: typeof window !== 'undefined',
  setDevice: (device) =>
    set({ device, isMobile: device === 'mobile', ready: true }),
}))

function classify(width: number, coarsePointer: boolean, ua: string): DeviceKind {
  const uaMobile = /Android|iPhone|iPod|Opera Mini|IEMobile|Mobile/i.test(ua)
  const uaTablet = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))
  if (width < 768 || (coarsePointer && uaMobile)) return 'mobile'
  if (width < 1024 || (coarsePointer && uaTablet)) return 'tablet'
  return 'desktop'
}

/**
 * Starts (or refreshes) global device detection. Called once from the root
 * page component; safe to call again - listeners are re-registered cleanly.
 */
export function initDeviceDetection(): () => void {
  const apply = () => {
    if (typeof window === 'undefined') return
    const width = window.innerWidth
    const coarse =
      window.matchMedia('(pointer: coarse)').matches ||
      window.matchMedia('(hover: none)').matches
    const kind = classify(width, coarse, navigator.userAgent)
    useDeviceStore.getState().setDevice(kind)
    document.documentElement.dataset.device = kind
  }

  apply()
  window.addEventListener('resize', apply, { passive: true })
  window.addEventListener('orientationchange', apply, { passive: true })
  return () => {
    window.removeEventListener('resize', apply)
    window.removeEventListener('orientationchange', apply)
  }
}
