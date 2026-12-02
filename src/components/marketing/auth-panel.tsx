'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { apiPost, storeSessionToken } from '@/lib/use-api'
import { useAppStore, type SessionUser } from '@/store/app-store'
import { BrandWordmark } from '@/components/shared/brand-mark'
import { EASE_OUT, Reveal3D, Stagger, StaggerItem } from '@/components/shared/reveal'
import { FloatingOrbs } from '@/components/shared/app-fx'
import { Float3D } from '@/components/shared/scroll-3d'

interface AuthResponse {
  user: SessionUser
  sessionToken?: string
}

type Mode = 'signin' | 'register' | 'forgot'

const PROMISES = [
  {
    icon: ShieldCheck,
    title: 'Server-side privacy enforcement',
    text: 'Hidden fields are stripped on our servers - never merely hidden in the browser.',
  },
  {
    icon: Zap,
    title: 'Instant scan alerts',
    text: 'Know the moment a QR of yours is scanned, wherever you are.',
  },
  {
    icon: MessagesSquare,
    title: 'Anonymous finder chat',
    text: 'Coordinate returns without ever exposing your phone number.',
  },
  {
    icon: ShieldCheck,
    title: 'Family-grade control',
    text: 'Per-member permissions, guardian approvals and elder-friendly pages.',
  },
]

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function AuthPanel() {
  const navigate = useAppStore((s) => s.navigate)
  return (
    <div className="fx-cosmos mkt-root grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden p-10 lg:flex xl:p-14">
        {/* Neon grid texture + glow blobs (decorative) */}
        <div className="fx-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="float-slow absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand/20 blur-3xl" />
          <div className="float-slower absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-violet/20 blur-3xl" />
          <div className="absolute bottom-[18%] right-[10%] h-72 w-72 rounded-full bg-cyan/10 blur-[100px]" />
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => navigate('home')}
            aria-label="Back to QRSafe home"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white/50"
          >
            <BrandWordmark
              markClassName="h-8 w-8 text-white"
              textClassName="text-xl font-semibold text-white"
            />
          </button>
        </div>

        <div className="relative max-w-md">
          <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight text-white xl:text-[2.75rem]">
            One QR. Everything connected.
            <span className="text-aurora block">Nothing over-shared.</span>
          </h1>
          <ul className="mt-10 space-y-5">
            {PROMISES.map((p, i) => (
              <li key={p.title} className="flex gap-4">
                <Float3D y={i % 2 === 0 ? 6 : -6} rotate={i % 2 === 0 ? 1.5 : -1.5} duration={7 + i}>
                  <span className="glass-chip flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-brand neon-teal">
                    <p.icon className="size-4.5" />
                  </span>
                </Float3D>
                <div>
                  <p className="text-sm font-semibold text-white">{p.title}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-white/55">{p.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative flex items-center gap-2 text-xs text-white/40">
          <span className="h-1.5 w-1.5 rounded-full bg-good" />
          Made in India · Privacy enforced on our servers
        </p>
      </div>

      {/* Form card */}
      <div className="flex items-center justify-center px-4 py-10 sm:px-6 lg:px-10">
        <AuthCard />
      </div>
    </div>
  )
}

function AuthCard() {
  const initialMode = useAppStore((s) => s.authMode)
  const [mode, setMode] = useState<Mode>(initialMode === 'register' ? 'register' : 'signin')
  const [resetEmail, setResetEmail] = useState('')
  const navigate = useAppStore((s) => s.navigate)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE_OUT }}
      className="w-full max-w-md"
    >
      <div className="mb-6 lg:hidden">
        <button type="button" onClick={() => navigate('home')} aria-label="Back to QRSafe home">
          <BrandWordmark />
        </button>
      </div>

      <Reveal3D lift={70} className="relative">
        <FloatingOrbs count={5} />
        <div className="glass-strong rounded-3xl p-6 sm:p-8">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="mb-4 flex items-center gap-1.5 text-xs font-semibold text-white/55 transition-colors hover:text-white"
          >
            <ArrowRight className="size-3.5 rotate-180" />
            Back to site
          </button>

          <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
            Welcome to QRSafe
          </h2>
          <p className="mt-1.5 text-sm text-white/55">
            Sign in to manage your identities, or create an account in under a minute.
          </p>

          {mode === 'forgot' ? (
            <div className="mt-7">
              <ResetForm
                initialEmail={resetEmail}
                onBack={() => setMode('signin')}
              />
            </div>
          ) : (
          <Tabs
            value={mode}
            onValueChange={(v) => setMode(v as Mode)}
            className="mt-7"
          >
            <TabsList className="glass-chip grid h-11 w-full grid-cols-2 rounded-full p-1">
              <TabsTrigger
                value="signin"
                className="h-9 rounded-full text-sm font-semibold text-white/60 data-[state=active]:bg-brand/20! data-[state=active]:text-brand!"
              >
                Sign in
              </TabsTrigger>
              <TabsTrigger
                value="register"
                className="h-9 rounded-full text-sm font-semibold text-white/60 data-[state=active]:bg-brand/20! data-[state=active]:text-brand!"
              >
                Create account
              </TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="mt-6">
              <SignInForm onForgot={(email) => { setResetEmail(email); setMode('forgot') }} />
            </TabsContent>
            <TabsContent value="register" className="mt-6">
              <RegisterForm />
            </TabsContent>
          </Tabs>
          )}
        </div>
      </Reveal3D>

      <DemoHint onUseDemo={() => setMode('signin')} />
    </motion.div>
  )
}

function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
}: {
  id: string
  value: string
  onChange: (v: string) => void
  autoComplete?: string
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input
        id={id}
        type={visible ? 'text' : 'password'}
        className="h-11 pr-11"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-lg text-white/55 transition-colors hover:bg-white/10 hover:text-white"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p role="alert" className="text-[11px] font-medium text-coral">
      {message}
    </p>
  )
}

function SignInForm({ onForgot }: { onForgot: (email: string) => void }) {
  const setUser = useAppStore((s) => s.setUser)
  const navigate = useAppStore((s) => s.navigate)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    setFormError(null)
    const next: { email?: string; password?: string } = {}
    if (!EMAIL_RE.test(email.trim())) next.email = 'Enter a valid email address'
    if (password.length === 0) next.password = 'Password is required'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setLoading(true)
    try {
      const data = await apiPost<AuthResponse>('/api/auth/login', {
        email: email.trim(),
        password,
      })
      storeSessionToken(data.sessionToken)
      setUser(data.user)
      toast.success(`Welcome back, ${data.user.name}`)
      // Land on the full site so every section stays reachable; the navbar
      // now shows Dashboard + account quick links.
      navigate('home')
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not sign you in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Stagger>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <StaggerItem>
          <div className="space-y-1.5">
            <Label htmlFor="si-email" className="text-xs font-medium text-white/70">
              Email
            </Label>
            <Input
              id="si-email"
              type="email"
              className="h-11"
              placeholder="you@example.in"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setErrors((x) => ({ ...x, email: undefined }))
              }}
              autoComplete="email"
            />
            <FieldError message={errors.email} />
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="si-password" className="text-xs font-medium text-white/70">
                Password
              </Label>
              <button
                type="button"
                onClick={() => onForgot(email)}
                className="text-xs font-semibold text-brand transition-colors hover:text-cyan"
              >
                Forgot password?
              </button>
            </div>
            <PasswordInput
              id="si-password"
              value={password}
              onChange={(v) => {
                setPassword(v)
                setErrors((x) => ({ ...x, password: undefined }))
              }}
              autoComplete="current-password"
            />
            <FieldError message={errors.password} />
          </div>
        </StaggerItem>

        {formError && (
          <p
            role="alert"
            className="rounded-xl border border-coral/30 bg-coral/10 px-3 py-2 text-xs font-medium text-coral"
          >
            {formError}
          </p>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="fx-btn-primary h-11 w-full disabled:opacity-60"
        >
          {loading ? (
            <>
              <LoaderCircle className="size-4 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </form>
    </Stagger>
  )
}

function RegisterForm() {
  const setUser = useAppStore((s) => s.setUser)
  const navigate = useAppStore((s) => s.navigate)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [consent, setConsent] = useState(false)
  const [errors, setErrors] = useState<{
    name?: string
    email?: string
    password?: string
    phone?: string
  }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    setFormError(null)
    const next: typeof errors = {}
    if (name.trim().length < 2) next.name = 'Your full name is required'
    if (!EMAIL_RE.test(email.trim())) next.email = 'Enter a valid email address'
    if (password.length < 8) next.password = 'Use at least 8 characters'
    if (phone.trim() && phone.replace(/\D/g, '').length < 10)
      next.phone = 'Enter a 10-digit number or leave this empty'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setLoading(true)
    try {
      const data = await apiPost<AuthResponse>('/api/auth/register', {
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim(),
        marketingConsent: consent,
      })
      storeSessionToken(data.sessionToken)
      setUser(data.user)
      toast.success(`Welcome to QRSafe, ${data.user.name.split(' ')[0]}`)
      // New users stay on the public site: everything remains browsable and
      // the navbar exposes Dashboard / QR identities / Items one tap away.
      navigate('home')
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not create your account. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Stagger>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <StaggerItem>
          <div className="space-y-1.5">
            <Label htmlFor="rg-name" className="text-xs font-medium text-white/70">
              Full name
            </Label>
            <Input
              id="rg-name"
              className="h-11"
              placeholder="Aarav Sharma"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setErrors((x) => ({ ...x, name: undefined }))
              }}
              autoComplete="name"
            />
            <FieldError message={errors.name} />
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="space-y-1.5">
            <Label htmlFor="rg-email" className="text-xs font-medium text-white/70">
              Email
            </Label>
            <Input
              id="rg-email"
              type="email"
              className="h-11"
              placeholder="you@example.in"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setErrors((x) => ({ ...x, email: undefined }))
              }}
              autoComplete="email"
            />
            <FieldError message={errors.email} />
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="space-y-1.5">
            <Label htmlFor="rg-password" className="text-xs font-medium text-white/70">
              Password
            </Label>
            <PasswordInput
              id="rg-password"
              value={password}
              onChange={(v) => {
                setPassword(v)
                setErrors((x) => ({ ...x, password: undefined }))
              }}
              autoComplete="new-password"
            />
            <p className="text-[11px] text-white/45">Minimum 8 characters.</p>
            <FieldError message={errors.password} />
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="space-y-1.5">
            <Label htmlFor="rg-phone" className="text-xs font-medium text-white/70">
              Phone <span className="font-normal text-white/45">(optional)</span>
            </Label>
            <Input
              id="rg-phone"
              inputMode="tel"
              className="h-11"
              placeholder="10-digit mobile"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value)
                setErrors((x) => ({ ...x, phone: undefined }))
              }}
              autoComplete="tel"
            />
            <FieldError message={errors.phone} />
          </div>
        </StaggerItem>

        <StaggerItem>
          <label className="glass-chip flex items-start gap-2.5 rounded-xl px-3.5 py-3">
            <Checkbox
              checked={consent}
              onCheckedChange={(v) => setConsent(v === true)}
              aria-label="Receive product updates"
              className="mt-0.5"
            />
            <span className="text-xs leading-relaxed text-white/55">
              Send me product updates and safety tips. You can unsubscribe at any
              time.
            </span>
          </label>
        </StaggerItem>

        {formError && (
          <p
            role="alert"
            className="rounded-xl border border-coral/30 bg-coral/10 px-3 py-2 text-xs font-medium text-coral"
          >
            {formError}
          </p>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="fx-btn-primary h-11 w-full disabled:opacity-60"
        >
          {loading ? (
            <>
              <LoaderCircle className="size-4 animate-spin" />
              Creating account...
            </>
          ) : (
            <>
              Create account
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </form>
    </Stagger>
  )
}

function ResetForm({
  initialEmail,
  onBack,
}: {
  initialEmail: string
  onBack: () => void
}) {
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string; confirm?: string }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    setFormError(null)
    const next: typeof errors = {}
    if (!EMAIL_RE.test(email.trim())) next.email = 'Enter a valid email address'
    if (password.length < 8) next.password = 'Use at least 8 characters'
    if (confirm !== password) next.confirm = 'Passwords do not match'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setLoading(true)
    try {
      // Server now requires a verified reset token (email alone is never
      // enough proof) - surface its guidance instead of a fake success.
      await apiPost('/api/auth/reset-password', {
        email: email.trim(),
        password,
      })
      toast.success('Password updated!')
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not reset your password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Stagger>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-semibold text-white/55 transition-colors hover:text-white"
        >
          <ArrowRight className="size-3.5 rotate-180" />
          Back to sign in
        </button>

        <div>
          <h3 className="font-display text-lg font-semibold text-white">Reset password</h3>
          <p className="mt-1 text-xs leading-relaxed text-white/50">
            For your protection, a verified reset link is required - password
            changes by email alone are disabled.
          </p>
        </div>

        <StaggerItem>
          <div className="space-y-1.5">
            <Label htmlFor="rs-email" className="text-xs font-medium text-white/70">
              Email
            </Label>
            <Input
              id="rs-email"
              type="email"
              className="h-11"
              placeholder="you@example.in"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setErrors((x) => ({ ...x, email: undefined }))
              }}
              autoComplete="email"
            />
            <FieldError message={errors.email} />
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="space-y-1.5">
            <Label htmlFor="rs-password" className="text-xs font-medium text-white/70">
              New password
            </Label>
            <PasswordInput
              id="rs-password"
              value={password}
              onChange={(v) => {
                setPassword(v)
                setErrors((x) => ({ ...x, password: undefined }))
              }}
              autoComplete="new-password"
            />
            <FieldError message={errors.password} />
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="space-y-1.5">
            <Label htmlFor="rs-confirm" className="text-xs font-medium text-white/70">
              Confirm new password
            </Label>
            <PasswordInput
              id="rs-confirm"
              value={confirm}
              onChange={(v) => {
                setConfirm(v)
                setErrors((x) => ({ ...x, confirm: undefined }))
              }}
              autoComplete="new-password"
            />
            <FieldError message={errors.confirm} />
          </div>
        </StaggerItem>

        {formError && (
          <p
            role="alert"
            className="rounded-xl border border-coral/30 bg-coral/10 px-3 py-2 text-xs font-medium text-coral"
          >
            {formError}
          </p>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="fx-btn-primary h-11 w-full disabled:opacity-60"
        >
          {loading ? (
            <>
              <LoaderCircle className="size-4 animate-spin" />
              Updating password...
            </>
          ) : (
            <>
              Reset password
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </form>
    </Stagger>
  )
}

function DemoHint({ onUseDemo }: { onUseDemo: () => void }) {
  const setEmailAndFill = () => {
    // Switch to the Sign-in tab FIRST (onUseDemo may change the active mode,
    // which re-renders the form), then fill the inputs once they exist.
    onUseDemo()
    requestAnimationFrame(() => {
      const emailInput = document.getElementById('si-email') as HTMLInputElement | null
      const pwInput = document.getElementById('si-password') as HTMLInputElement | null
      if (!emailInput || !pwInput) return
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value',
      )?.set
      setter?.call(emailInput, 'demo@qrsafe.in')
      emailInput.dispatchEvent(new Event('input', { bubbles: true }))
      setter?.call(pwInput, 'Demo@12345')
      pwInput.dispatchEvent(new Event('input', { bubbles: true }))
      pwInput.focus()
    })
  }

  return (
    <div className="fx-border-glow mt-6 rounded-2xl p-px">
      <div className="dk flex items-start gap-3 rounded-[15px] bg-[#0a1424] px-4 py-3.5">
        <Sparkles className="mt-0.5 size-4 shrink-0 text-brand" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-white/90">Try the demo</p>
          <p className="mt-0.5 font-mono text-[11px] leading-relaxed text-white/50">
            demo@qrsafe.in / Demo@12345
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={setEmailAndFill}
          className="h-9 shrink-0 rounded-lg border-brand/40 bg-white/10 text-xs font-semibold text-brand hover:bg-brand/20 hover:text-brand"
        >
          Fill
        </Button>
      </div>
    </div>
  )
}
