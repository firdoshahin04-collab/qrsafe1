'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { BadgeCheck, Quote, Star } from 'lucide-react'
import type { ReactNode } from 'react'
import { SectionHeading } from '@/components/shared/section-heading'
import { AuroraBlobs, Reveal } from '@/components/shared/reveal'
import { Counter } from '@/components/shared/scroll-3d'

interface Testimonial {
  name: string
  city: string
  role: string
  quote: string
  tone: 'brand' | 'violet' | 'coral' | 'gold'
}

const TONE_STYLES = {
  brand: 'bg-ink/5 text-ink/70',
  violet: 'bg-ink/5 text-ink/70',
  coral: 'bg-ink/5 text-ink/70',
  gold: 'bg-ink/5 text-ink/70',
} as const

const TOP_ROW: Testimonial[] = [
  {
    name: 'Priya Sharma',
    city: 'Mumbai',
    role: 'QR Tag Customer',
    quote:
      'My laptop bag had a QRSafe tag. Someone found it at a metro station, scanned it, and I got an alert in minutes. Got it back the same evening.',
    tone: 'brand',
  },
  {
    name: 'Rahul Verma',
    city: 'Delhi',
    role: 'Pet Owner',
    quote:
      'Put a QRSafe tag on my dog collar. A neighbour scanned it when he slipped out. The finder only saw my phone number — everything else stayed private.',
    tone: 'violet',
  },
  {
    name: 'Anjali Mehta',
    city: 'Pune',
    role: 'Mother of two',
    quote:
      'School ID cards with QRSafe gave me peace of mind. The emergency panel is brilliant — teachers see exactly what is needed, nothing more.',
    tone: 'coral',
  },
  {
    name: 'Vikram Singh',
    city: 'Jaipur',
    role: 'Small business owner',
    quote:
      'Ordered 50 tags for my shop inventory. Checkout was as easy as any big shopping site and delivery was quick. The dashboard keeps everything organised.',
    tone: 'gold',
  },
]

const BOTTOM_ROW: Testimonial[] = [
  {
    name: 'Sana Khan',
    city: 'Hyderabad',
    role: 'QR Tag Customer',
    quote:
      'Lost my water bottle at a wedding. Someone scanned the tag and called me directly. No app for them, no personal details exposed for me. Perfect.',
    tone: 'gold',
  },
  {
    name: 'Arjun Patel',
    city: 'Ahmedabad',
    role: 'Family plan user',
    quote:
      'Added my parents to the family hub. One place to see everyone is safe. The setup took less than five minutes and the UI is very clear.',
    tone: 'brand',
  },
  {
    name: 'Meera Iyer',
    city: 'Bengaluru',
    role: 'Emergency ID user',
    quote:
      'My father has a medical condition. His QRSafe emergency tag shows blood group and emergency contacts to helpers. This product genuinely helps.',
    tone: 'violet',
  },
  {
    name: 'Karan Malhotra',
    city: 'Chandigarh',
    role: 'QR Tag Customer',
    quote:
      'The scan alerts feel instant. Every time someone views my identity page, I know. Feels like Apple-level polish, made for India.',
    tone: 'coral',
  },
]

/** Aggregate proof strip values — the counters run once when scrolled into view. */
const STATS: Array<{ value: ReactNode; label: string }> = [
  { value: <Counter value={10000} suffix="+" />, label: 'Scans resolved' },
  { value: <Counter value={4.9} decimals={1} suffix="/5" />, label: 'Average rating' },
  { value: '< 30 min', label: 'Median reunion time' },
  { value: '100%', label: 'Private by design' },
]

function Stars() {
  return (
    <div className="flex items-center gap-0.5" aria-label="5 out of 5 stars">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className="size-3.5 fill-gold text-gold" aria-hidden="true" />
      ))}
    </div>
  )
}

function TestimonialCard({ t }: { t: Testimonial }) {
  const initials = t.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')

  return (
    <figure className="w-[300px] shrink-0 rounded-2xl border border-line bg-white p-5 shadow-[0_14px_34px_-24px_rgba(16,27,43,0.3)] transition-all hover:-translate-y-1 hover:border-brand/40 hover:shadow-[0_22px_48px_-26px_rgba(16,27,43,0.35)] sm:w-[340px]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className={`flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${TONE_STYLES[t.tone]}`}
            aria-hidden="true"
          >
            {initials}
          </span>
          <figcaption className="min-w-0">
            <p className="flex items-center gap-1 text-sm font-semibold text-ink">
              {t.name}
              <BadgeCheck className="size-3.5 shrink-0 text-brand" aria-hidden="true" />
            </p>
            <p className="truncate text-xs text-ink-soft">
              {t.role} · {t.city}
            </p>
          </figcaption>
        </div>
        <Quote className="size-5 shrink-0 text-brand/30" aria-hidden="true" />
      </div>
      <Stars />
      <blockquote className="mt-3 text-sm leading-relaxed text-ink-soft">“{t.quote}”</blockquote>
    </figure>
  )
}

/**
 * Social-proof section: two counter-scrolling marquee rows of verified
 * customer stories, each resting on a static 3D tilt plane. Static grid
 * under reduced motion.
 */
export default function Testimonials() {
  const reduce = useReducedMotion()

  const marqueeProps = (reverse: boolean) =>
    reduce
      ? {}
      : {
          animate: { x: reverse ? ['-50%', '0%'] : ['0%', '-50%'] },
          transition: { duration: reverse ? 42 : 38, ease: 'linear' as const, repeat: Infinity },
        }

  return (
    <section id="testimonials" className="relative overflow-hidden py-20 lg:py-28">
      <AuroraBlobs variant="teal" />
      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Loved across India"
          icon={Star}
          title="Real stories from people who got"
          highlight="their things back."
          subtitle="Thousands of scans, reunions and emergency moments every month. Here is what QRSafe users say."
        />
      </div>

      <div className="relative mt-12 space-y-5">
        <div style={{ perspective: '1000px' }}>
          <div
            className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
            style={{ transform: 'rotateX(7deg)', transformStyle: 'preserve-3d' }}
            aria-label="Customer testimonials"
          >
            <motion.div className="flex w-max gap-5 px-5" {...marqueeProps(false)}>
              {(reduce ? TOP_ROW : [...TOP_ROW, ...TOP_ROW]).map((t, i) => (
                <TestimonialCard key={`top-${t.name}-${i}`} t={t} />
              ))}
            </motion.div>
          </div>
        </div>
        <div style={{ perspective: '1000px' }}>
          <div
            className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
            style={{ transform: 'rotateX(7deg)', transformStyle: 'preserve-3d' }}
            aria-hidden={reduce ? undefined : 'true'}
          >
            <motion.div className="flex w-max gap-5 px-5" {...marqueeProps(true)}>
              {(reduce ? BOTTOM_ROW : [...BOTTOM_ROW, ...BOTTOM_ROW]).map((t, i) => (
                <TestimonialCard key={`bottom-${t.name}-${i}`} t={t} />
              ))}
            </motion.div>
          </div>
        </div>
      </div>

      {/* Aggregate proof strip */}
      <div className="relative mx-auto mt-12 w-full max-w-5xl px-4 sm:px-6">
        <Reveal>
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-white p-5 sm:grid-cols-4 sm:p-6">
            {STATS.map((s) => (
              <div key={s.label} className="text-center">
                <p className="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">{s.value}</p>
                <p className="mt-1 text-[11px] font-medium text-ink-soft sm:text-xs">{s.label}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
