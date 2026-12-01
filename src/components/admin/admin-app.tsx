'use client'

import { useCallback, useEffect, useState } from 'react'
import { Toaster } from '@/components/ui/sonner'
import { apiGet } from '@/lib/use-api'
import { Orbit3D } from '@/components/shared/scroll-3d'
import { AdminSessionProvider, AdminSession } from './context'
import AdminLogin from './login'
import AdminShell from './shell'

interface MeResponse {
  admin: AdminSession | null
}

/**
 * Admin entry point: verifies the existing session cookie, then renders the
 * login screen or the console shell. No credentials are cached client-side.
 */
export default function AdminApp() {
  const [status, setStatus] = useState<'checking' | 'anon' | 'authed'>('checking')
  const [admin, setAdmin] = useState<AdminSession | null>(null)

  const fetchMe = useCallback(() => {
    apiGet<MeResponse>('/api/admin/auth/me')
      .then((data) => {
        setAdmin(data.admin)
        setStatus(data.admin ? 'authed' : 'anon')
      })
      .catch(() => {
        setAdmin(null)
        setStatus('anon')
      })
  }, [])

  useEffect(() => {
    fetchMe()
  }, [fetchMe])

  /** Event handler: a successful login refreshes the session from the server. */
  function handleAuthenticated() {
    setStatus('checking')
    fetchMe()
  }

  function signOut() {
    setAdmin(null)
    setStatus('anon')
  }

  if (status === 'checking') {
    return (
      <div className="surface-night relative flex min-h-screen items-center justify-center overflow-hidden">
        {/* Slow 3D orbit rings behind the session check — exclusive threshold feel */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
          <Orbit3D size={380} rings={3} duration={18} className="opacity-40" />
        </div>
        <div className="relative flex flex-col items-center gap-4" role="status" aria-label="Verifying session">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/15 border-t-brand" />
          <p className="text-sm text-white/50">Verifying administrator session...</p>
        </div>
      </div>
    )
  }

  if (status === 'anon' || !admin) {
    return (
      <>
        {/* One toaster for the WHOLE admin console — without it every
            toast.success/error in the admin views was silently swallowed
            (the marketing Toaster unmounts with the marketing shell). */}
        <Toaster position="bottom-right" closeButton />
        <AdminLogin onAuthenticated={handleAuthenticated} />
      </>
    )
  }

  return (
    <AdminSessionProvider value={{ admin, signOut }}>
      {/* Same toaster instance covers the console shell. */}
      <Toaster position="bottom-right" closeButton />
      <AdminShell admin={admin} />
    </AdminSessionProvider>
  )
}
