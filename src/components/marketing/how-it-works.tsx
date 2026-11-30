'use client'

import { useRef, useState } from 'react'
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import {
  BellRing,
  Check,
  Link2,
  MessageCircle,
  QrCode,
  ScanLine,
  SlidersHorizontal,
  UserRoundPlus,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { EASE_OUT, Parallax, Reveal, Reveal3D, Tilt3D } from '@/components/shared/reveal'
import { WordReveal } from '@/components/shared/scroll-fx'
import { ScrollRotate } from '@/components/shared/scroll-3d'

interface Step {
  n: string
  title: string
  copy: string
}

const STEPS: Step[] = [
  {
    n: '01',
    title: 'Create your identity',
    copy: 'Add a name and a few details for the item, person or ID you want to protect.',
  },
  {
    n: '02',
    title: 'Customize what others can see',
    copy: 'Toggle every field on or off. Hidden data never leaves our servers.',
  },
  {
    n: '03',
    title: 'Connect your QR',
    copy: 'Attach the tag to your bag, laptop, luggage or ID card.',
  },
  {
    n: '04',
    title: 'Someone scans it',
    copy: 'Any phone camera works - no app to install, nothing to sign up for.',
  },
  {
    n: '05',
    title: 'Receive a secure notification',
    copy: 'Get an instant alert the moment your QR is scanned.',
  },
  {
    n: '06',
    title: 'Communicate privately',
    copy: 'Chat through QRSafe without ever sharing your number or address.',
  },
]

const STEP_ICONS = [UserRoundPlus, SlidersHorizontal, Link2, ScanLine, BellRing, MessageCircle]

export default function HowItWorks() {
  const reduce = useReducedMotion()

  return (
    <section id="how-it-works" className="aurora-mesh relative scroll-mt-24 bg-secondary/60">
      {/* Decorative depth behind the pinned stage - contained, non-interactive. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <Parallax speed={36} className="absolute inset-0">
          <div className="absolute left-[2%] top-24 h-72 w-72 rounded-full bg-brand/10 blur-3xl sm:left-[6%] sm:h-96 sm:w-96" />
          <div className="absolute right-[2%] top-[560px] h-64 w-64 rounded-full bg-violet/10 blur-3xl sm:right-[6%] sm:top-[820px] sm:h-80 sm:w-80" />
        </Parallax>
      </div>

      {/* Ghost step numeral that levels out as it scrolls into view. */}
      <ScrollRotate
        from={10}
        className="pointer-events-none absolute right-[2%] top-20 hidden select-none lg:block"
      >
        <span
          aria-hidden="true"
          className="font-display block text-[9rem] font-bold leading-none tracking-tight text-brand/10 xl:text-[12rem]"
        >
          06
        </span>
      </ScrollRotate>

      <div className="relative mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <Reveal3D className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-brand-strong">
            <span aria-hidden="true" className="h-px w-8 bg-brand" />
            How it works
          </span>
          <h2 className="font-display mt-5 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            <WordReveal text="From lost to found, in six calm steps." />
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink-soft">
            One identity, one tag, one scan. Everything in between is designed to
            be obvious for the finder and private for you.
          </p>
        </Reveal3D>

        {reduce ? null : (
          <div className="hidden lg:block">
            <StickyStory />
          </div>
        )}

        {!reduce && <MobileSteps className="mt-14 lg:hidden" />}
        {reduce && <MobileSteps className="mt-14" />}
      </div>
    </section>
  )
}

/** Crossfades one layer in/out across its slice of the scroll progress. */
function StepLayer({
  index,
  count,
  progress,
  children,
}: {
  index: number
  count: number
  progress: MotionValue<number>
  children: React.ReactNode
}) {
  const seg = 1 / count
  // The first step must be fully visible before any scrolling happens,
  // otherwise the sticky story opens on a completely blank screen.
  const first = index === 0
  const stops = first
    ? [0, seg - 0.055, seg]
    : [index * seg, index * seg + 0.055, (index + 1) * seg - 0.055, (index + 1) * seg]
  const opacity = useTransform(progress, stops, first ? [1, 1, 0] : [0, 1, 1, 0])
  const y = useTransform(progress, stops, first ? [0, 0, -16] : [16, 0, 0, -16])
  return (
    <motion.div style={{ opacity, y }} className="absolute inset-0">
      {children}
    </motion.div>
  )
}

/**
 * whileInView 3D settle for step content. Deliberately independent from the
 * scroll-linked StepLayer crossfade above - transform/opacity only, and the
 * entrance is skipped entirely when reduced motion is preferred.
 */
function StepSettle({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, rotateX: 6, y: 18, transformPerspective: 900 }}
      whileInView={{ opacity: 1, rotateX: 0, y: 0, transformPerspective: 900 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  )
}

function StickyStory() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end end'],
  })
  const progressScale = useTransform(scrollYProgress, [0, 1], [0.04, 1])
  const [active, setActive] = useState(0)

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    setActive(Math.min(STEPS.length - 1, Math.max(0, Math.floor(v * STEPS.length))))
  })

  return (
    <div ref={ref} className="relative h-[300vh]">
      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
          {/* Left: crossfading step copy */}
          <div>
            <div className="relative h-56">
              {STEPS.map((step, i) => (
                <StepLayer key={step.n} index={i} count={STEPS.length} progress={scrollYProgress}>
                  <StepSettle>
                    <div className="flex flex-col gap-4">
                      {/* Step badge: spring pulse + glow ring each time the step becomes active */}
                      <motion.span
                        animate={
                          reduce
                            ? undefined
                            : active === i
                              ? { scale: [1, 1.12, 1] }
                              : { scale: 1 }
                        }
                        transition={{ duration: 0.55, ease: EASE_OUT }}
                        className="relative inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-brand font-display text-sm font-bold text-white shadow-sm"
                      >
                        <motion.span
                          aria-hidden="true"
                          initial={{ opacity: 0 }}
                          animate={
                            reduce
                              ? undefined
                              : { opacity: active === i ? [0, 0.9, 0] : 0 }
                          }
                          transition={{ duration: 0.9, ease: EASE_OUT }}
                          className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-brand/60"
                        />
                        {step.n}
                      </motion.span>
                      <h3 className="font-display text-3xl font-semibold tracking-tight text-ink">
                        {step.title}
                      </h3>
                      <p className="max-w-md text-base leading-relaxed text-ink-soft">{step.copy}</p>
                    </div>
                  </StepSettle>
                </StepLayer>
              ))}
            </div>

            <div className="mt-8 flex items-center gap-4" aria-hidden="true">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-line">
                <motion.div
                  style={{ scaleX: progressScale }}
                  className="h-full w-full origin-left rounded-full bg-brand"
                />
              </div>
              <span className="font-display text-xs font-semibold tracking-wider text-ink-soft">
                {active + 1} / {STEPS.length}
              </span>
            </div>
          </div>

          {/* Right: the phone stays while screens swap */}
          <div className="flex justify-center">
            <Tilt3D max={5} glare={false}>
              <div className="w-[260px] rounded-[2.5rem] border border-line bg-gradient-to-b from-white to-secondary p-2 shadow-[0_40px_80px_-34px_rgba(16,27,43,0.35)]">
                <div className="relative h-[440px] overflow-hidden rounded-[2.15rem] bg-background">
                  <div className="flex items-center justify-between border-b border-line bg-white px-4 py-2.5">
                    <span className="text-xs font-bold tracking-tight text-ink">
                      QR<span className="text-brand">Safe</span>
                    </span>
                    <span className="text-[10px] font-medium text-ink-soft">Secure preview</span>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 top-[45px]">
                    {STEPS.map((_, i) => {
                      const Icon = STEP_ICONS[i]
                      return (
                        <StepLayer
                          key={i}
                          index={i}
                          count={STEPS.length}
                          progress={scrollYProgress}
                        >
                          <StepSettle className="h-full">
                            <PhoneStepScreen index={i} icon={Icon} />
                          </StepSettle>
                        </StepLayer>
                      )
                    })}
                  </div>
                  {/* Scroll-synced progress hairline along the bottom edge */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-4 bottom-2 h-[3px] overflow-hidden rounded-full bg-line"
                  >
                    <motion.div
                      style={{ scaleX: progressScale }}
                      className="h-full w-full origin-left rounded-full bg-brand"
                    />
                  </div>
                </div>
              </div>
            </Tilt3D>
          </div>
        </div>
      </div>
    </div>
  )
}

const SCREEN_LABELS = [
  'New identity',
  'Privacy controls',
  'Attach tag',
  'QR scanned',
  'Notification',
  'Private chat',
]

function PhoneStepScreen({
  index,
  icon: Icon,
}: {
  index: number
  icon: React.ComponentType<{ className?: string }>
}) {
  return (
    <div className="flex h-full flex-col gap-3 px-4 py-4">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-mint text-brand-strong">
          <Icon className="size-3.5" />
        </span>
        {SCREEN_LABELS[index]}
      </div>

      <div className="flex-1 rounded-2xl border border-line bg-white p-3.5">
        {index === 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-mint" />
              <div className="h-2.5 w-24 rounded-full bg-secondary" />
            </div>
            <div className="h-9 rounded-lg border border-line bg-background px-3 text-[11px] leading-9 text-ink-soft">
              Office Backpack
            </div>
            <div className="h-9 rounded-lg bg-brand text-center text-[11px] font-semibold leading-9 text-white">
              Create identity
            </div>
          </div>
        )}
        {index === 1 && (
          <div className="space-y-2.5">
            {[
              { label: 'Display name', on: true },
              { label: 'Item category', on: true },
              { label: 'Phone number', on: false },
              { label: 'Home address', on: false },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-ink">{row.label}</span>
                <span
                  className={cn(
                    'flex h-5 w-9 items-center rounded-full px-0.5',
                    row.on ? 'justify-end bg-brand' : 'justify-start bg-input',
                  )}
                >
                  <span className="h-4 w-4 rounded-full bg-white shadow-sm" />
                </span>
              </div>
            ))}
          </div>
        )}
        {index === 2 && (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-brand-strong">
              <QrCode className="size-6" />
            </span>
            <p className="text-[11px] font-medium text-ink">Tag QR-7F3K is live</p>
            <div className="h-1.5 w-28 rounded-full bg-secondary">
              <div className="h-full w-3/4 rounded-full bg-good" />
            </div>
            <p className="text-[10px] text-ink-soft">Attach it to your bag</p>
          </div>
        )}
        {index === 3 && (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-brand-strong">
              <ScanLine className="size-6" />
              <span className="ping-ring absolute inset-0 rounded-2xl border-2 border-brand/40" />
            </span>
            <p className="text-[11px] font-medium text-ink">Someone just scanned your QR</p>
            <p className="text-[10px] text-ink-soft">Any camera, any phone, no app</p>
          </div>
        )}
        {index === 4 && (
          <div className="space-y-3">
            <div className="flex items-start gap-2.5 rounded-xl bg-night p-3 text-white">
              <BellRing className="mt-0.5 size-4 text-warn" />
              <div>
                <p className="text-[11px] font-semibold">Your QR was scanned</p>
                <p className="mt-0.5 text-[10px] text-white/60">Office Backpack - just now</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[10px] text-ink-soft">
              <Check className="size-3.5 text-good" />
              Location of the finder is never shared
            </div>
          </div>
        )}
        {index === 5 && (
          <div className="space-y-3">
            <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-secondary px-3 py-2 text-[11px] text-ink">
              Hi! I found this bag near Gate 3. Where can I drop it?
            </div>
            <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-brand px-3 py-2 text-[11px] text-white">
              Thank you! Could we meet at the metro gate at 6 PM?
            </div>
            <p className="text-[10px] text-ink-soft">Numbers and addresses stay hidden</p>
          </div>
        )}
      </div>
    </div>
  )
}

/** Vertical step list - used on mobile and for reduced motion. */
function MobileSteps({ className }: { className?: string }) {
  const reduce = useReducedMotion()
  const listRef = useRef<HTMLOListElement>(null)

  // Scroll-linked progress: a brand line fills the dashed connector as the
  // user scrolls through the step list.
  const { scrollYProgress } = useScroll({
    target: listRef,
    offset: ['start 82%', 'end 55%'],
  })
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28 })

  return (
    <div className={cn('relative mx-auto max-w-2xl', className)}>
      {!reduce && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 left-[21px] top-10 w-[2px] overflow-hidden"
        >
          <motion.div
            style={{ scaleY: progress }}
            className="h-full w-full origin-top rounded-full bg-brand"
          />
        </div>
      )}
      <ol ref={listRef} className="relative space-y-0">
        {STEPS.map((step, i) => {
          const Icon = STEP_ICONS[i]
          return (
            <li key={step.n}>
              <Reveal className="relative flex gap-4 pb-8 last:pb-0" delay={i * 0.05}>
                <div className="flex flex-col items-center">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-mint text-brand-strong">
                    <Icon className="size-5" />
                  </span>
                  {i < STEPS.length - 1 && (
                    <span className="mt-2 w-px flex-1 border-l border-dashed border-line" />
                  )}
                </div>
                <div className="pb-1 pt-1">
                  <p className="text-xs font-semibold tracking-wider text-brand-strong">
                    STEP {step.n}
                  </p>
                  <h3 className="font-display mt-1 text-lg font-semibold tracking-tight text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{step.copy}</p>
                </div>
              </Reveal>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
