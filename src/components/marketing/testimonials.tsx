'use client'

import { BadgeCheck, Quote, Star } from 'lucide-react'
import type { ReactNode } from 'react'
import { SectionHeading } from '@/components/shared/section-heading'
import { AuroraBlobs, Flip3D, Reveal, Tilt3D } from '@/components/shared/reveal'
import { Counter, GlowDivider, Marquee3D } from '@/components/shared/scroll-3d'
import { ScrollScale } from '@/components/shared/scroll-fx'

interface Testimonial {
  name: string
  city: string
  role: string
  quote: string
  tone: 'brand' | 'violet' | 'coral' | 'gold'
}

const TONE_STYLES = {
  brand: 'text-brand',
  violet: 'text-violet',
  coral: 'text-coral',
  gold: 'text-gold',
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
    <div
      className="flex items-center gap-0.5 drop-shadow-[0_0_6px_rgba(250,204,21,0.55)]"
      role="img"
      aria-label="5 out of 5 stars"
    >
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
    <Tilt3D max={5} className="h-full">
      <figure className="glass glass-hover flex h-full w-full flex-col rounded-2xl p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="shrink-0 rounded-full bg-gradient-to-br from-brand to-violet p-0.5"
              aria-hidden="true"
            >
              <span
                className={`flex size-10 items-center justify-center rounded-full bg-[#0a1424] text-sm font-bold ${TONE_STYLES[t.tone]}`}
              >
                {initials}
              </span>
            </span>
            <figcaption className="min-w-0">
              <p className="flex items-center gap-1 text-sm font-semibold text-white">
                {t.name}
                <BadgeCheck className="size-3.5 shrink-0 text-brand" aria-hidden="true" />
              </p>
              <p className="truncate text-xs text-white/45">
                {t.role} · {t.city}
              </p>
            </figcaption>
          </div>
          <Quote className="size-5 shrink-0 text-brand/40" aria-hidden="true" />
        </div>
        <div className="mt-3">
          <Stars />
        </div>
        <blockquote className="mt-3 text-sm leading-relaxed text-white/75">
          “{t.quote}”
        </blockquote>
      </figure>
    </Tilt3D>
  )
}

/**
 * Social-proof section: two counter-scrolling 3D marquee rows of verified
 * customer stories, each resting on a tilted glass plane that scales in on
 * scroll. Static single row under reduced motion.
 */
export default function Testimonials() {
  const topItems: ReactNode[] = TOP_ROW.map((t, i) => (
    <Flip3D key={t.name} delay={i * 0.08}>
      <TestimonialCard t={t} />
    </Flip3D>
  ))
  const bottomItems: ReactNode[] = BOTTOM_ROW.map((t, i) => (
    <Flip3D key={t.name} delay={i * 0.08}>
      <TestimonialCard t={t} />
    </Flip3D>
  ))

  return (
    <section id="testimonials" className="relative overflow-hidden py-20 lg:py-28">
      <AuroraBlobs variant="teal" />
      {/* Extra decorative glow blobs */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 max-sm:hidden">
        <div className="absolute left-1/4 top-8 size-72 rounded-full bg-violet/10 blur-[110px]" />
        <div className="absolute bottom-6 right-10 size-80 rounded-full bg-brand/15 blur-[110px]" />
      </div>

      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Loved across India"
          icon={Star}
          title="Real stories from people who got"
          highlight="their things back."
          subtitle="Thousands of scans, reunions and emergency moments every month. Here is what QRSafe users say."
        />
      </div>

      <ScrollScale from={0.94} className="relative mt-12">
        <div className="space-y-5">
          <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
            <Marquee3D
              items={topItems}
              ariaLabel="Customer testimonials"
              itemClassName="w-[300px] shrink-0 px-2.5 sm:w-[340px]"
              tilt={7}
              duration={38}
            />
          </div>
          <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
            <Marquee3D
              items={bottomItems}
              reverse
              itemClassName="w-[300px] shrink-0 px-2.5 sm:w-[340px]"
              tilt={7}
              duration={42}
            />
          </div>
        </div>
      </ScrollScale>

      {/* Aggregate proof strip */}
      <div className="relative mx-auto mt-12 w-full max-w-5xl px-4 sm:px-6">
        <GlowDivider className="mb-10" />
        <Reveal>
          <div className="glass glass-hover grid grid-cols-2 gap-3 rounded-2xl p-5 sm:grid-cols-4 sm:p-6">
            {STATS.map((s) => (
              <div key={s.label} className="text-center">
                <p className="font-display text-xl font-bold tracking-tight text-white text-glow-teal sm:text-2xl">
                  {s.value}
                </p>
                <p className="mt-1 text-[11px] font-medium text-white/45 sm:text-xs">{s.label}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
