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
import { Parallax, Reveal3D } from '@/components/shared/reveal'
import { Stagger, StaggerItem, WordReveal } from '@/components/shared/scroll-fx'
import { ScrollRotate } from '@/components/shared/scroll-3d'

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
  // Secret staff entry: SIX rapid taps (<900ms apart) on the support email
  // open the operations console. The stricter gesture means visitors who
  // simply want to select/copy the address (the text is selectable now) can
  // never land in the admin console by accident.
  const tapCount = useRef(0)
  const lastTapAt = useRef(0)

  const onSupportEmailTap = () => {
    const now = Date.now()
    if (now - lastTapAt.current > 900) tapCount.current = 0
    lastTapAt.current = now
    tapCount.current += 1
    if (tapCount.current >= 6) {
      tapCount.current = 0
      navigate('admin')
    }
  }

  return (
    <section id="support" className="relative scroll-mt-24 overflow-hidden">
      {/* Decorative glow blobs drifting with the scroll (contained, aria-hidden) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <Parallax speed={26} className="absolute -left-24 top-24 max-sm:hidden">
          <div className="size-72 rounded-full bg-brand/15 blur-[110px]" />
        </Parallax>
        <Parallax speed={-18} className="absolute -right-16 bottom-16 max-sm:hidden">
          <div className="size-80 rounded-full bg-violet/12 blur-[110px]" />
        </Parallax>
      </div>

      <div className="relative mx-auto grid w-full max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8 lg:py-28">
        <div>
          <Reveal3D>
            <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-brand">
              <span aria-hidden="true" className="h-px w-8 bg-brand" />
              FAQ
            </span>
            <h2 className="font-display mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              <WordReveal text="Questions, answered" />{' '}
              <span className="text-brand text-glow-teal">
                <WordReveal text="honestly." delay={0.18} />
              </span>
            </h2>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-white/60">
              Straight answers about privacy, orders, delivery and scans - the
              same way we would explain it to a friend.
            </p>
          </Reveal3D>
          <Stagger className="mt-8" gap={0.06}>
            <Accordion
              type="single"
              collapsible
              className="space-y-3"
            >
              {FAQS.map((faq) => (
                <StaggerItem key={faq.q} y={18}>
                  <AccordionItem
                    value={faq.q}
                    className="glass glass-hover rounded-2xl px-4 transition-all duration-300 data-[state=open]:border-brand/40 data-[state=open]:shadow-[0_0_24px_-8px_rgba(20,217,194,0.35)]"
                  >
                    <AccordionTrigger className="py-5 text-left font-display text-[15px] font-semibold tracking-tight text-white hover:no-underline hover:text-brand data-[state=open]:text-brand [&>svg]:text-brand/70!">
                      {faq.q}
                    </AccordionTrigger>
                    <AccordionContent className="pb-5 text-sm leading-relaxed text-white/60">
                      {faq.a}
                    </AccordionContent>
                  </AccordionItem>
                </StaggerItem>
              ))}
            </Accordion>
          </Stagger>
        </div>

        <Reveal3D delay={0.15}>
          <Stagger className="space-y-4" gap={0.08}>
            {/* Support channel card */}
            <StaggerItem y={24}>
              <div className="glass glass-hover rounded-2xl p-6 sm:p-8">
                <div className="flex items-center gap-3">
                  <ScrollRotate from={5} className="shrink-0">
                    <span className="glass-chip neon-teal flex h-11 w-11 items-center justify-center rounded-2xl text-brand">
                      <LifeBuoy className="size-5" />
                    </span>
                  </ScrollRotate>
                  <div>
                    <h3 className="font-display text-lg font-semibold tracking-tight text-white">
                      Talk to a human.
                    </h3>
                    <p className="text-xs text-white/45">
                      Real support, based in India. We reply within one business day.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label="Support email"
                  onClick={onSupportEmailTap}
                  className="glass-chip mt-5 flex w-full cursor-pointer items-center gap-3 rounded-full px-4 py-3 text-left transition-colors duration-300 hover:border-brand/40 hover:shadow-[0_0_24px_-8px_rgba(20,217,194,0.35)]"
                >
                  <Mail className="size-4 shrink-0 text-brand" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-white/45">
                      Support email
                    </p>
                    <p className="text-sm font-semibold text-brand">support@qrsafe.in</p>
                  </div>
                </button>
                <a
                  href="mailto:support@qrsafe.in?subject=QRSafe%20support%20request"
                  className="mt-2 flex items-center justify-center gap-1.5 text-xs font-semibold text-brand/90 underline-offset-4 transition-colors hover:text-brand hover:underline"
                >
                  <Mail className="size-3.5" aria-hidden="true" />
                  Open in your mail app
                </a>
              </div>
            </StaggerItem>

            {/* Enquiry form card */}
            <StaggerItem y={24}>
              <div className="glass glass-hover rounded-2xl p-6 sm:p-8">
                <ContactForm />
              </div>
            </StaggerItem>
          </Stagger>
        </Reveal3D>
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
      className="space-y-4"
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
            className="h-11 rounded-xl border-white/10 bg-white/5 text-white placeholder:text-white/30"
            value={form.name}
            onChange={(e) => set('name')(e.target.value)}
            autoComplete="name"
          />
          {errors.name && <p className="text-[11px] font-medium text-coral">{errors.name}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cs-email" className="text-xs font-medium text-white/70">
            Email
          </Label>
          <Input
            id="cs-email"
            type="email"
            className="h-11 rounded-xl border-white/10 bg-white/5 text-white placeholder:text-white/30"
            value={form.email}
            onChange={(e) => set('email')(e.target.value)}
            autoComplete="email"
          />
          {errors.email && (
            <p className="text-[11px] font-medium text-coral">{errors.email}</p>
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
          className="min-h-24 resize-none rounded-xl border-white/10 bg-white/5 text-white placeholder:text-white/30"
          placeholder="How can we help?"
          value={form.message}
          onChange={(e) => set('message')(e.target.value)}
        />
        {errors.message && (
          <p className="text-[11px] font-medium text-coral">{errors.message}</p>
        )}
      </div>

      {submitError && (
        <p
          role="alert"
          className="rounded-xl border border-coral/40 bg-coral/10 px-3 py-2 text-xs font-medium text-coral"
        >
          {submitError}
        </p>
      )}

      <Button
        type="submit"
        disabled={submitting}
        className="h-11 w-full rounded-xl bg-gradient-to-r from-brand to-cyan px-6 text-sm font-semibold text-[#04121a] shadow-[0_10px_34px_-10px_rgba(20,217,194,0.55)] transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_44px_-10px_rgba(20,217,194,0.7)] disabled:translate-y-0"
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
