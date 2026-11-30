'use client'

import { useRef, useState } from 'react'
import {
  CircleCheck,
  LifeBuoy,
  LoaderCircle,
  Mail,
  Send,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { apiPost } from '@/lib/use-api'
import { useAppStore } from '@/store/app-store'
import { AuroraBlobs, Reveal, Reveal3D, Tilt3D, Z } from '@/components/shared/reveal'

const FAQS = [
  {
    q: 'How does scanning work without an app?',
    a: 'Any smartphone camera recognises the QR. It opens a secure QRSafe page in the browser - no download and no sign-up for the finder.',
  },
  {
    q: 'What information is shared?',
    a: 'Only what you explicitly allow. Every field - display name, category, phone, address, medical alert - is individually toggled, and hidden fields are removed on our servers before the page is served.',
  },
  {
    q: 'Can I pause a QR?',
    a: 'Yes. Pause or revoke any identity from your dashboard in one tap. Paused QRs stop resolving immediately and can be reactivated later.',
  },
  {
    q: 'What if someone finds my bag?',
    a: 'They scan the tag, see only what you allow, and send a found report or message. You get an instant notification and coordinate the return through private, anonymous chat.',
  },
  {
    q: "Is my child's data safe?",
    a: "Children's identities are guardian-controlled with school-safe defaults: no address, no direct contact details, and every change requires guardian approval before it goes live.",
  },
  {
    q: 'Do you track live location?',
    a: 'No. QR scanning is not GPS tracking. We never log a finder\'s location or follow anyone - you only learn what the finder chooses to tell you.',
  },
]

interface FormState {
  name: string
  email: string
  message: string
}

const EMPTY_FORM: FormState = { name: '', email: '', message: '' }

export default function FaqSupport() {
  const navigate = useAppStore((s) => s.navigate)
  // Secret staff entry: rapid taps on the support email open the operations console.
  const tapCount = useRef(0)
  const lastTapAt = useRef(0)

  const onSupportEmailTap = () => {
    const now = Date.now()
    if (now - lastTapAt.current > 2500) tapCount.current = 0
    lastTapAt.current = now
    tapCount.current += 1
    if (tapCount.current >= 5) {
      tapCount.current = 0
      navigate('admin')
    }
  }

  return (
    <section
      id="support"
      className="night-section-alt relative scroll-mt-24"
    >
      <AuroraBlobs variant="teal" />
      <div className="relative mx-auto grid w-full max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8 lg:py-28">
        <div>
          <Reveal3D>
            <span className="inline-flex items-center rounded-full border border-brand/25 bg-brand/15 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">
              FAQ
            </span>
            <h2 className="text-3d-night font-display mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Questions, answered <span className="text-aurora">honestly.</span>
            </h2>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-white/60">
              Straight answers about privacy, orders, delivery and scans - the
              same way we would explain it to a friend.
            </p>
          </Reveal3D>
          <Reveal delay={0.1} className="mt-8">
            <Accordion
              type="single"
              collapsible
              className="night-card rounded-2xl px-6"
            >
              {FAQS.map((faq, i) => (
                <Reveal3D key={faq.q} delay={Math.min(i * 0.04, 0.3)} amount={10} lift={30}>
                  <AccordionItem
                    value={faq.q}
                    className={`${i < FAQS.length - 1 ? 'border-white/10' : 'border-b-0'} rounded-xl px-2 transition-colors duration-300 hover:bg-white/[0.05]`}
                  >
                    <AccordionTrigger className="py-5 text-left font-display text-[15px] font-semibold tracking-tight text-white hover:no-underline hover:text-brand [&>svg]:text-white/50 [&>svg]:hover:text-brand">
                      {faq.q}
                    </AccordionTrigger>
                    <AccordionContent className="pb-5 text-sm leading-relaxed text-white/60">
                      {faq.a}
                    </AccordionContent>
                  </AccordionItem>
                </Reveal3D>
              ))}
            </Accordion>
          </Reveal>
        </div>

        <Reveal delay={0.15}>
          <Tilt3D max={7} lift={12} className="rounded-3xl">
            <div className="night-card rounded-3xl p-6 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.7)] [transform-style:preserve-3d] sm:p-8">
              <div className="flex items-center gap-3">
                <Z depth={40} className="shrink-0">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-brand/25 bg-brand/15 text-brand">
                    <LifeBuoy className="size-5" />
                  </span>
                </Z>
                <div>
                  <h3 className="font-display text-lg font-semibold tracking-tight text-white">
                    Talk to a human.
                  </h3>
                  <p className="text-xs text-white/60">
                    Real support, based in India. We reply within one business day.
                  </p>
                </div>
              </div>

            <button
              type="button"
              aria-label="Support email"
              onClick={onSupportEmailTap}
              className="mt-5 flex w-full cursor-pointer select-none items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-left transition-colors hover:border-brand/40"
            >
              <Mail className="size-4 shrink-0 text-brand" />
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-white/60">
                  Support email
                </p>
                <p className="text-sm font-semibold text-white">support@qrsafe.in</p>
              </div>
            </button>

            <ContactForm />
            </div>
          </Tilt3D>
        </Reveal>
      </div>
    </section>
  )
}

function ContactForm() {
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const set = (key: keyof FormState) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
    setSent(false)
  }

  const submit = async () => {
    setSubmitError(null)
    const next: Partial<Record<keyof FormState, string>> = {}
    if (form.name.trim().length < 2) next.name = 'Your name is required'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      next.email = 'Enter a valid email address'
    if (form.message.trim().length < 10) next.message = 'Tell us a little more (10+ characters)'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    try {
      await apiPost('/api/support', {
        subject: 'Website enquiry',
        email: form.email.trim(),
        message: form.message.trim(),
        category: 'GENERAL',
      })
      setSent(true)
      setForm(EMPTY_FORM)
      toast.success('Message received - we reply within one business day.')
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : 'Could not send your message. Please try again.'
      setSubmitError(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      className="mt-6 space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="cs-name" className="text-xs font-medium text-white/70">
            Name
          </Label>
          <Input
            id="cs-name"
            className="h-11 border-white/10 bg-white/[0.06] text-white placeholder:text-white/30 focus-visible:ring-brand/40"
            value={form.name}
            onChange={(e) => set('name')(e.target.value)}
            autoComplete="name"
          />
          {errors.name && <p className="text-[11px] font-medium text-danger-soft">{errors.name}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cs-email" className="text-xs font-medium text-white/70">
            Email
          </Label>
          <Input
            id="cs-email"
            type="email"
            className="h-11 border-white/10 bg-white/[0.06] text-white placeholder:text-white/30 focus-visible:ring-brand/40"
            value={form.email}
            onChange={(e) => set('email')(e.target.value)}
            autoComplete="email"
          />
          {errors.email && (
            <p className="text-[11px] font-medium text-danger-soft">{errors.email}</p>
          )}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="cs-message" className="text-xs font-medium text-white/70">
          Message
        </Label>
        <Textarea
          id="cs-message"
          rows={4}
          className="min-h-24 resize-none border-white/10 bg-white/[0.06] text-white placeholder:text-white/30 focus-visible:ring-brand/40"
          placeholder="How can we help?"
          value={form.message}
          onChange={(e) => set('message')(e.target.value)}
        />
        {errors.message && (
          <p className="text-[11px] font-medium text-danger-soft">{errors.message}</p>
        )}
      </div>

      {submitError && (
        <p
          role="alert"
          className="rounded-xl border border-danger-soft/40 bg-danger-soft/10 px-3 py-2 text-xs font-medium text-danger-soft"
        >
          {submitError}
        </p>
      )}

      <Button
        type="submit"
        disabled={submitting}
        className="h-11 w-full rounded-xl bg-brand text-white hover:bg-brand-strong"
      >
        {submitting ? (
          <>
            <LoaderCircle className="size-4 animate-spin" />
            Sending...
          </>
        ) : sent ? (
          <>
            <CircleCheck className="size-4" />
            Message sent
          </>
        ) : (
          <>
            <Send className="size-4" />
            Send message
          </>
        )}
      </Button>
    </form>
  )
}
