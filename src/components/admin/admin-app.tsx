'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiGet } from '@/lib/use-api'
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
      <div className="surface-night flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4" role="status" aria-label="Verifying session">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/15 border-t-brand" />
          <p className="text-sm text-white/50">Verifying administrator session...</p>
        </div>
      </div>
    )
  }

  if (status === 'anon' || !admin) {
    return <AdminLogin onAuthenticated={handleAuthenticated} />
  }

  return (
    <AdminSessionProvider value={{ admin, signOut }}>
      <AdminShell admin={admin} />
    </AdminSessionProvider>
  )
}
