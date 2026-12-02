'use client'

import { FormEvent, useState } from 'react'
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BrandMark } from '@/components/shared/brand-mark'
import { Reveal, Reveal3D, RevealSide } from '@/components/shared/reveal'
import { Orbit3D } from '@/components/shared/scroll-3d'
import { FloatingOrbs } from '@/components/shared/app-fx'
import { apiPost, apiSend, storeSessionToken } from '@/lib/use-api'
import { cn } from '@/lib/utils'


interface Step1Response {
  admin?: unknown
  mfaRequired?: boolean
  challenge?: string
}

export default function AdminLogin({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<{ kind: 'invalid' | 'locked' | 'generic'; message: string } | null>(null)

  // MFA step
  const [challenge, setChallenge] = useState<string | null>(null)
  const [code, setCode] = useState('')

  // Forgot password
  const [forgotOpen, setForgotOpen] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotBusy, setForgotBusy] = useState(false)
  const [forgotDone, setForgotDone] = useState(false)

  function resetErrors() {
    setError(null)
  }

  async function submitCredentials(e: FormEvent) {
    e.preventDefault()
    resetErrors()
    if (!email.trim() || !password) {
      setError({ kind: 'invalid', message: 'Enter your email and password.' })
      return
    }
    setSubmitting(true)
    try {
      const data = await apiPost<Step1Response & { sessionToken?: string }>('/api/admin/auth/login', {
        email: email.trim(),
        password,
      })
      if (data && data.mfaRequired && data.challenge) {
        setChallenge(data.challenge)
        setCode('')
        setError(null)
      } else {
        storeSessionToken(data?.sessionToken)
        onAuthenticated()
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign in failed'
      if (/locked/i.test(message)) setError({ kind: 'locked', message })
      else setError({ kind: 'invalid', message })
    } finally {
      setSubmitting(false)
    }
  }

  async function submitMfa(e: FormEvent) {
    e.preventDefault()
    resetErrors()
    if (!/^\d{6}$/.test(code)) {
      setError({ kind: 'invalid', message: 'Enter the 6-digit code from your authenticator.' })
      return
    }
    setSubmitting(true)
    try {
      const step2 = await apiSend<{ sessionToken?: string }>('/api/admin/auth/login', 'PUT', { challenge, code })
      storeSessionToken(step2?.sessionToken)
      onAuthenticated()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Verification failed'
      if (/expired|sign in again/i.test(message)) {
        setChallenge(null)
        setCode('')
        setPassword('')
        setError({ kind: 'generic', message })
      } else if (/locked/i.test(message)) {
        // Rate-limit lockouts during the MFA step were previously styled as
        // "invalid credentials" (red) - they are amber timed lockouts.
        setError({ kind: 'locked', message })
      } else {
        setError({ kind: 'invalid', message })
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function submitForgot() {
    // Staff credentials are deliberately provisioned by the Super Admin only
    // (no self-serve reset endpoint). Show the real recovery channel instead
    // of pretending to email anyone.
    setForgotBusy(false)
    setForgotDone(true)
  }

  const step = challenge ? 'mfa' : 'credentials'

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[1.1fr_1fr]">
      {/* Brand / security panel */}
      <div className="surface-night relative hidden flex-col justify-between overflow-hidden p-10 lg:flex">
        <Reveal className="pointer-events-none absolute inset-0" delay={0.1} y={0}>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(18,184,166,0.55) 1px, transparent 1px), linear-gradient(90deg, rgba(18,184,166,0.55) 1px, transparent 1px)',
              backgroundSize: '56px 56px',
              maskImage: 'radial-gradient(ellipse 70% 60% at 40% 30%, black 30%, transparent 100%)',
            }}
          />
        </Reveal>
        <FloatingOrbs count={6} />
        <RevealSide direction="left" delay={0.05} distance={40}>
          <div className="relative">
            <span className="inline-flex items-center gap-2.5">
              <BrandMark className="h-8 w-8 text-white" />
              <span className="font-display text-xl font-semibold tracking-tight text-white">
                QR<span className="text-brand">Safe</span>
              </span>
            </span>
            <p className="mt-1.5 text-xs uppercase tracking-[0.28em] text-white/40">Administration</p>
          </div>
        </RevealSide>

        <Reveal3D delay={0.2} lift={44} amount={10}>
          <div className="relative max-w-md">
            {/* Decorative 3D orbit rings drifting behind the pitch */}
            <Orbit3D
              size={300}
              rings={2}
              duration={20}
              className="pointer-events-none absolute -bottom-24 -right-16 opacity-30"
            />
            <h2 className="font-display text-3xl font-semibold leading-snug text-white">
              The control room for every identity on the platform.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-white/60">
              Restricted access. All actions are logged and audited with a tamper-evident hash chain.
            </p>
            <ul className="mt-8 space-y-3 text-sm text-white/70">
              <li className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
                Least-privilege roles enforced on every API call.
              </li>
              <li className="flex items-start gap-3">
                <Fingerprint className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
                Two-factor verification for privileged accounts.
              </li>
              <li className="flex items-start gap-3">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
                Customer private data is never exposed here.
              </li>
            </ul>
          </div>
        </Reveal3D>

        <Reveal delay={0.45} y={10}>
          <p className="relative text-xs text-white/35">
            QRSafe internal system. Unauthorised use is prohibited.
          </p>
        </Reveal>
      </div>

      {/* Form panel */}
      <div className="relative flex items-center justify-center bg-background px-4 py-10 sm:px-8">
        {/* Rotating 3D orbit rings behind the sign-in glass */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
          <Orbit3D size={440} rings={2} duration={22} className="opacity-40" />
        </div>
        <Reveal3D lift={80} amount={20} delay={0.15} className="relative z-10 w-full max-w-md">
          <div className="liquid-glass rounded-3xl p-6 sm:p-8">
            <FloatingOrbs count={5} className="opacity-60" />
          <div className="mb-7 flex flex-col items-start gap-3">
            <span className="liquid-chip inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium text-ink-soft">
              <Lock className="h-3.5 w-3.5 text-brand" aria-hidden />
              Protected area
            </span>
            <div className="lg:hidden">
              <span className="inline-flex items-center gap-2">
                <BrandMark className="h-7 w-7 text-ink" />
                <span className="font-display text-lg font-semibold text-ink">
                  QR<span className="text-brand">Safe</span> Admin
                </span>
              </span>
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">
              {step === 'credentials' ? 'Administrator sign in' : 'Two-factor verification'}
            </h1>
            <p className="text-sm text-ink-soft">
              {step === 'credentials'
                ? 'Use your staff credentials issued by the platform owner.'
                : 'Enter the 6-digit code from your authenticator app.'}
            </p>
          </div>

          {step === 'credentials' ? (
            <form onSubmit={submitCredentials} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="admin-email">Email</Label>
                <Input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter admin email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="admin-password">Password</Label>
                  <button
                    type="button"
                    onClick={() => setForgotOpen(true)}
                    className="text-xs font-medium text-brand-strong hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-ink-soft hover:bg-muted hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                  </button>
                </div>
              </div>

              {error ? <InlineError kind={error.kind} message={error.message} /> : null}

              <Button type="submit" className="liquid-btn liquid-btn-primary h-11 w-full" disabled={submitting}>
                {submitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <LogIn className="mr-2 h-4 w-4" aria-hidden />
                )}
                {submitting ? 'Verifying...' : 'Sign in securely'}
              </Button>

            </form>
          ) : (
            <form onSubmit={submitMfa} className="space-y-4" noValidate>
              <Input
                aria-label="6-digit verification code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="h-14 text-center font-mono text-xl tracking-[0.55em]"
              />
              {error ? <InlineError kind={error.kind} message={error.message} /> : null}
              <Button
                type="submit"
                className="liquid-btn liquid-btn-primary h-11 w-full"
                disabled={submitting || code.length < 6}
              >
                {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <ShieldCheck className="mr-2 h-4 w-4" aria-hidden />}
                {submitting ? 'Verifying...' : 'Verify and continue'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="liquid-btn liquid-btn-ghost h-10 w-full"
                onClick={() => {
                  setChallenge(null)
                  setCode('')
                  resetErrors()
                }}
              >
                <ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> Back to sign in
              </Button>
            </form>
          )}

          <p className="relative mt-8 text-center text-xs text-ink-soft">
            No registration. Staff accounts are provisioned by the Super Admin only.
          </p>
          </div>
        </Reveal3D>
      </div>

      {/* Forgot password dialog */}
      <Dialog open={forgotOpen} onOpenChange={(open) => { setForgotOpen(open); if (!open) setForgotDone(false) }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Reset request</DialogTitle>
            <DialogDescription>
              The platform owner will review the request and issue a new credential.
            </DialogDescription>
          </DialogHeader>
          {forgotDone ? (
            <div className="rounded-lg border border-line bg-mint/60 px-3.5 py-3 text-sm text-ink">
              <p className="font-semibold">Reset requests are handled by the platform owner.</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                Email support@qrsafe.in from your registered address and your
                credentials will be re-issued after verification.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="forgot-email">Account email</Label>
              <Input
                id="forgot-email"
                type="email"
                placeholder="you@qrsafe.in"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
              />
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              className="liquid-btn liquid-btn-ghost"
              onClick={() => setForgotOpen(false)}
            >
              Close
            </Button>
            {!forgotDone ? (
              <Button
                className="liquid-btn liquid-btn-primary"
                onClick={submitForgot}
                disabled={forgotBusy || !forgotEmail.trim()}
              >
                {forgotBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <Mail className="mr-2 h-4 w-4" aria-hidden />}
                Send request
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function InlineError({ kind, message }: { kind: 'invalid' | 'locked' | 'generic'; message: string }) {
  const locked = kind === 'locked'
  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm',
        locked ? 'border-warn/40 bg-orange-50 text-orange-800' : 'border-red-200 bg-red-50 text-red-700'
      )}
    >
      <Lock className={cn('mt-0.5 h-4 w-4 shrink-0', locked ? 'text-warn' : 'text-red-500')} aria-hidden />
      <span>{message}</span>
    </div>
  )
}
