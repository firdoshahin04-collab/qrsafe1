'use client'

import { useEffect } from 'react'
import dynamic from 'next/dynamic'
import { toast } from 'sonner'
import { useAppStore, View } from '@/store/app-store'
import { useThemeStore } from '@/store/theme-store'
import { apiGet } from '@/lib/use-api'
import { FxBackdrop } from '@/components/shared/app-fx'
import { initDeviceDetection } from '@/store/device-store'
import MarketingSite from '@/components/marketing/marketing-site'

// Heavy, rarely-visited views are code-split so the landing page stays lean.
const CustomerDashboard = dynamic(() => import('@/components/dashboard/customer-dashboard'))
const AdminApp = dynamic(() => import('@/components/admin/admin-app'))
const ScanExperience = dynamic(() => import('@/components/scan/scan-experience'))

/**
 * Applies the persisted colour theme to <html> for the application views
 * (dashboard / admin / scan). The marketing shell manages `fx-mode` itself;
 * when one of those unmounts to show an app view, this bridge re-applies it
 * so the whole product shares one theme.
 */
function useAppThemeBridge() {
  const theme = useThemeStore((s) => s.theme)
  const view = useAppStore((s) => s.view)
  // Only app views are managed here. The marketing shell adds/strips
  // `fx-mode` itself (child effects run before parent ones, so this hook
  // must stay hands-off while marketing is mounted). Re-running on view
  // change re-applies the class after marketing's unmount cleanup removed it.
  useEffect(() => {
    const isAppView = view === 'dashboard' || view === 'admin' || view === 'scan'
    if (!isAppView) return
    document.documentElement.classList.toggle('fx-mode', theme === 'night')
    return () => document.documentElement.classList.remove('fx-mode')
  }, [theme, view])
}

/**
 * QRSafe - single-route application shell.
 *
 * Deep links:
 *   /?scan=<opaque-token>  -> public scan experience (encoded inside physical QRs)
 *   /?view=dashboard       -> customer dashboard entry
 */
export default function Page() {
  useAppThemeBridge()
  const view = useAppStore((s) => s.view)
  const scanToken = useAppStore((s) => s.scanToken)
  const user = useAppStore((s) => s.user)
  const authReady = useAppStore((s) => s.authReady)
  const openAuth = useAppStore((s) => s.openAuth)
  const openDashboard = useAppStore((s) => s.openDashboard)
  const openScan = useAppStore((s) => s.openScan)
  const setUser = useAppStore((s) => s.setUser)
  const setAuthReady = useAppStore((s) => s.setAuthReady)

  // Boot: restore session + handle deep link params.
  useEffect(() => {
    // Auto-detect phone / tablet / PC and mirror it to <html data-device> so
    // every view (marketing, dashboard, admin, scan) optimises itself.
    const stopDevice = initDeviceDetection()
    // Any 401 anywhere (expired session) clears the stored user so the shell
    // returns to the public site / sign-in instead of an error dead-end.
    const onUnauthorized = () => {
      setUser(null)
      toast.error('Your session has ended. Please sign in again.')
    }
    window.addEventListener('qrsafe:unauthorized', onUnauthorized)
    return () => {
      stopDevice()
      window.removeEventListener('qrsafe:unauthorized', onUnauthorized)
    }
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const scanParam = params.get('scan')
    const viewParam = params.get('view')

    apiGet<{ user: { id: string; email: string; name: string; phone: string | null; language: string } | null }>('/api/auth/me')
      .then((d) => {
        setUser(d.user)
        setAuthReady(true)
        if (scanParam) {
          openScan(scanParam, 'home')
        } else if (viewParam === 'auth') {
          openAuth('signin')
        } else if (viewParam === 'register') {
          openAuth('register')
        } else if (viewParam === 'dashboard' && d.user) {
          openDashboard()
        }
      })
      .catch(() => {
        setAuthReady(true)
        if (scanParam) openScan(scanParam, 'home')
        else if (viewParam === 'auth') openAuth('signin')
        else if (viewParam === 'register') openAuth('register')
      })
  }, [])

  // Keep document title in sync with the active environment.
  useEffect(() => {
    const titles: Record<View, string> = {
      home: 'QRSafe - Your identity. Your belongings. Your control.',
      auth: 'Sign in - QRSafe',
      dashboard: 'QRSafe Dashboard',
      admin: 'QRSafe Administration',
      scan: 'QRSafe Scan',
    }
    document.title = titles[view]
  }, [view])

  // Apply stored accessibility preferences.
  useEffect(() => {
    try {
      const prefs = JSON.parse(localStorage.getItem('qrsafe_a11y') || '{}')
      const root = document.documentElement
      root.classList.toggle('a11y-large-text', !!prefs.largeText)
      root.classList.toggle('a11y-high-contrast', !!prefs.highContrast)
      root.classList.toggle('a11y-reduced-motion', !!prefs.reducedMotion)
    } catch {}
  }, [])

  // Only the dashboard needs to wait for session restoration; the landing page
  // renders instantly so first paint is never blocked by the auth round-trip.
  if (!authReady && view === 'dashboard') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-muted-foreground/20 border-t-primary" aria-label="Loading QRSafe" />
          <p className="text-sm text-muted-foreground">Loading QRSafe...</p>
        </div>
      </div>
    )
  }

  if (view === 'scan' && scanToken) {
    return <FxAppShell><ScanExperience token={scanToken} /></FxAppShell>
  }

  if (view === 'admin') {
    return <FxAppShell><AdminApp /></FxAppShell>
  }

  if (view === 'dashboard' && user) {
    return <FxAppShell><CustomerDashboard /></FxAppShell>
  }

  if (view === 'auth' && !user) {
    return <MarketingSite authOnly />
  }

  return <MarketingSite />
}

/**
 * Fixed 3D backdrop painted behind the application shells so the glass
 * surfaces in fx-mode have the deep-space canvas to blur against.
 */
function FxAppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen">
      <FxBackdrop />
      {children}
    </div>
  )
}
