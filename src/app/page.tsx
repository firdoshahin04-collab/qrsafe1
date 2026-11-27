'use client'

import { useEffect } from 'react'
import dynamic from 'next/dynamic'
import { useAppStore, View } from '@/store/app-store'
import { apiGet } from '@/lib/use-api'
import MarketingSite from '@/components/marketing/marketing-site'

// Heavy, rarely-visited views are code-split so the landing page stays lean.
const CustomerDashboard = dynamic(() => import('@/components/dashboard/customer-dashboard'))
const AdminApp = dynamic(() => import('@/components/admin/admin-app'))
const ScanExperience = dynamic(() => import('@/components/scan/scan-experience'))

/**
 * QRSafe - single-route application shell.
 *
 * Deep links:
 *   /?scan=<opaque-token>  -> public scan experience (encoded inside physical QRs)
 *   /?view=dashboard       -> customer dashboard entry
 */
export default function Page() {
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
    const params = new URLSearchParams(window.location.search)
    const scanParam = params.get('scan')
    const viewParam = params.get('view') as View | null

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
    return <ScanExperience token={scanToken} />
  }

  if (view === 'admin') {
    return <AdminApp />
  }

  if (view === 'dashboard' && user) {
    return <CustomerDashboard />
  }

  if (view === 'auth' && !user) {
    return <MarketingSite authOnly />
  }

  return <MarketingSite />
}
