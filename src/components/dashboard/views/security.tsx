'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { apiDelete, apiPost, useApi } from '@/lib/use-api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Chip, ErrorPanel, ListSkeleton, PageHeader, SectionTitle, fmtDate, fmtDateTime, showErr } from '../ui'
import { Reveal3D, RevealSide } from '@/components/shared/reveal'
import {
  KeyRound,
  Laptop,
  Lightbulb,
  LockKeyhole,
  MonitorSmartphone,
  ShieldAlert,
} from 'lucide-react'

interface SecurityPayload {
  sessions: Array<{ id: string; device: string; createdAt: string; expiresAt: string; current: boolean }>
  recentFailedLogins: string[]
}

const TIPS = [
  'Use a unique password - it protects every QR identity you own.',
  'Revoke sessions from devices you no longer use, especially shared computers.',
  'We never ask for your password over chat or email. Support can verify you without it.',
  'A paused identity is reversible; a revoked one is not. Pause first when unsure.',
]

function strengthHint(pw: string): { label: string; tone: string } {
  let score = 0
  if (pw.length >= 8) score++
  if (pw.length >= 12) score++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++
  if (/\d/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  if (score <= 2) return { label: 'Weak', tone: 'text-red-600' }
  if (score <= 3) return { label: 'Fair', tone: 'text-orange-600' }
  if (score <= 4) return { label: 'Strong', tone: 'text-emerald-600' }
  return { label: 'Excellent', tone: 'text-emerald-700' }
}

export default function SecurityView() {
  const { data, error, loading, refresh } = useApi<SecurityPayload>('/api/security')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwBusy, setPwBusy] = useState(false)
  const [pwError, setPwError] = useState<string | null>(null)

  const inlineError = (() => {
    if (newPassword && confirmPassword && newPassword !== confirmPassword) return 'New passwords do not match'
    if (newPassword && newPassword.length < 8) return 'New password must be at least 8 characters'
    return null
  })()

  const revoke = async (id: string) => {
    setBusyId(id)
    try {
      await apiDelete(`/api/security?id=${id}`)
      toast.success('Session revoked')
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBusyId(null)
    }
  }

  const revokeAll = async () => {
    setBusyId('all')
    try {
      await apiDelete('/api/security?id=all')
      toast.success('All sessions revoked - you have been signed out everywhere')
      refresh()
    } catch (e) {
      showErr(e)
    } finally {
      setBusyId(null)
    }
  }

  const changePassword = async () => {
    const err = inlineError
    if (err) {
      setPwError(err)
      return
    }
    if (!currentPassword) {
      setPwError('Enter your current password')
      return
    }
    setPwError(null)
    setPwBusy(true)
    try {
      await apiPost('/api/settings', { currentPassword, newPassword })
      toast.success('Password changed. Other sessions were signed out.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      refresh()
    } catch (e) {
      setPwError(e instanceof Error ? e.message : 'Could not change password')
    } finally {
      setPwBusy(false)
    }
  }

  const strength = strengthHint(newPassword)

  return (
    <div className="space-y-6">
      <PageHeader title="Security" description="Sessions, password and everything keeping strangers out.">
        <Button
          variant="outline"
          className="liquid-btn liquid-btn-ghost h-11 gap-2"
          disabled={loading || busyId !== null}
          onClick={revokeAll}
        >
          <ShieldAlert className="size-4" aria-hidden /> Revoke all sessions
        </Button>
      </PageHeader>

      {error ? (
        <ErrorPanel message={error} onRetry={refresh} />
      ) : loading ? (
        <ListSkeleton rows={4} />
      ) : (
        <>
          <section aria-labelledby="sessions">
            <Reveal3D>
              <Card>
                <CardHeader>
                  <CardTitle id="sessions" className="flex items-center gap-2 text-base">
                    <MonitorSmartphone className="size-4" aria-hidden /> Active sessions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(data?.sessions?.length ?? 0) === 0 ? (
                    <p className="text-sm text-ink-soft">No active sessions.</p>
                  ) : (
                    <ul className="divide-y divide-line">
                      {data?.sessions.map((s) => (
                        <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                            <Laptop className="size-5" aria-hidden />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-ink">{s.device}</p>
                            <p className="text-xs text-ink-soft">
                              Signed in {fmtDate(s.createdAt)} · expires {fmtDate(s.expiresAt)}
                            </p>
                          </div>
                          {s.current ? <Chip tone="good">This device</Chip> : null}
                          {!s.current ? (
                            <Button
                              variant="outline"
                              className="liquid-btn liquid-btn-ghost h-11 text-xs"
                              disabled={busyId === s.id}
                              onClick={() => revoke(s.id)}
                            >
                              Revoke
                            </Button>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </Reveal3D>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Change password */}
            <RevealSide direction="left">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <LockKeyhole className="size-4" aria-hidden /> Change password
                  </CardTitle>
                </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="current-password" className="text-sm font-medium text-ink">Current password</label>
                  <Input
                    id="current-password"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="h-11"
                    autoComplete="current-password"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="new-password" className="text-sm font-medium text-ink">New password</label>
                  <Input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="h-11"
                    autoComplete="new-password"
                    aria-invalid={!!inlineError}
                  />
                  {newPassword ? (
                    <p className={`text-xs font-medium ${strength.tone}`}>Strength: {strength.label}</p>
                  ) : (
                    <p className="text-xs text-ink-soft">At least 8 characters. Longer is stronger.</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="confirm-password" className="text-sm font-medium text-ink">Confirm new password</label>
                  <Input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-11"
                    autoComplete="new-password"
                    aria-invalid={!!inlineError}
                  />
                </div>
                {pwError ? (
                  <p role="alert" className="text-sm font-medium text-red-600">{pwError}</p>
                ) : null}
                <Button
                  className="liquid-btn liquid-btn-primary h-11 w-full"
                  disabled={pwBusy || !!inlineError || !currentPassword || !newPassword || !confirmPassword}
                  onClick={changePassword}
                >
                  {pwBusy ? 'Changing...' : 'Change password'}
                </Button>
              </CardContent>
            </Card>
            </RevealSide>

            <RevealSide direction="right" delay={0.08}>
              <div className="space-y-6">
                {/* Failed logins */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <ShieldAlert className="size-4" aria-hidden /> Recent failed logins
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {(data?.recentFailedLogins?.length ?? 0) === 0 ? (
                      <p className="text-sm text-ink-soft">None recorded. All quiet on your account.</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {data?.recentFailedLogins.map((d, i) => (
                          <li key={i} className="text-sm text-ink-soft">
                            {fmtDateTime(d)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>

                {/* Tips */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Lightbulb className="size-4" aria-hidden /> Security tips
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <SectionTitle className="sr-only">Best practices</SectionTitle>
                    <ul className="space-y-2">
                      {TIPS.map((t, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-ink-soft">
                          <KeyRound className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden />
                          {t}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </RevealSide>
          </div>
        </>
      )}
    </div>
  )
}
