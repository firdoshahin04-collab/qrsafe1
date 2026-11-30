'use client'

import { motion, useReducedMotion } from 'framer-motion'
import {
  Baby,
  BadgeCheck,
  HandHeart,
  HeartHandshake,
  KeyRound,
  ShieldCheck,
  Type,
  type LucideIcon,
} from 'lucide-react'
import { Reveal, Reveal3D, Scroll3DRotate, Tilt3D, Z } from '@/components/shared/reveal'
import { cn } from '@/lib/utils'

interface MemberCard {
  key: string
  title: string
  subtitle: string
  icon: LucideIcon
  rotate: string
  accent: 'mint' | 'warn' | 'cyan' | 'soft'
  chips: string[]
  restricted?: string[]
  badge?: string
  largeText?: boolean
}

const CARDS: MemberCard[] = [
  {
    key: 'you',
    title: 'You',
    subtitle: 'Owner with full control',
    icon: ShieldCheck,
    rotate: 'lg:-rotate-2',
    accent: 'mint',
    chips: ['All permissions', 'Manage family'],
  },
  {
    key: 'senior',
    title: 'Senior parent',
    subtitle: 'Elder-friendly emergency page',
    icon: HeartHandshake,
    rotate: 'lg:rotate-1',
    accent: 'warn',
    chips: ['Receive alerts', 'Emergency page'],
    largeText: true,
  },
  {
    key: 'child',
    title: 'Child',
    subtitle: 'Guardian-controlled identity',
    icon: Baby,
    rotate: 'lg:-rotate-1',
    accent: 'cyan',
    chips: ['School-safe defaults'],
    restricted: ['Home address - never shown', 'Live location - never tracked'],
    badge: 'Guardian approval required',
  },
  {
    key: 'caregiver',
    title: 'Caregiver',
    subtitle: 'Limited, purposeful access',
    icon: HandHeart,
    rotate: 'lg:rotate-2',
    accent: 'soft',
    chips: ['View alerts', 'Receive notifications'],
  },
]

const ACCENTS: Record<MemberCard['accent'], string> = {
  mint: 'bg-gradient-to-br from-mint to-cyan/30 text-brand-strong',
  warn: 'bg-gradient-to-br from-warn/25 to-warn/10 text-[#8a5a00]',
  cyan: 'bg-gradient-to-br from-cyan/30 to-cyan/10 text-[#0b6c85]',
  soft: 'bg-gradient-to-br from-accent to-mint text-accent-foreground',
}

const CONNECTORS = [
  'M50 50 L10 8',
  'M50 50 L90 8',
  'M50 50 L10 92',
  'M50 50 L90 92',
]

const BENEFITS: Array<{ icon: LucideIcon; title: string; text: string }> = [
  {
    icon: KeyRound,
    title: 'Per-member permissions',
    text: 'Decide exactly what each member can view, edit or receive - down to individual fields.',
  },
  {
    icon: BadgeCheck,
    title: 'Guardian approvals for children',
    text: "Any change to a child's identity requires guardian sign-off before it goes live.",
  },
  {
    icon: Type,
    title: 'Elder-friendly large-text pages',
    text: 'Scan pages for seniors scale text up and simplify choices, in the language they prefer.',
  },
]

export default function FamilySafety() {
  const reduce = useReducedMotion()

  return (
    <section id="family-safety" className="aurora-mesh scroll-mt-24 bg-secondary/60">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-14 px-4 py-20 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-28">
        <Reveal>
          <Scroll3DRotate from={8}>
            <div className="relative transform-3d">
              {/* Connector diagram behind the cards (desktop only) */}
              <svg
                className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {CONNECTORS.map((d, i) =>
                  reduce ? (
                    <path
                      key={d}
                      d={d}
                      fill="none"
                      stroke="#12B8A6"
                      strokeOpacity="0.35"
                      strokeWidth="0.5"
                      strokeDasharray="2 2"
                      vectorEffect="non-scaling-stroke"
                    />
                  ) : (
                    <motion.path
                      key={d}
                      d={d}
                      fill="none"
                      stroke="#12B8A6"
                      strokeWidth="0.5"
                      vectorEffect="non-scaling-stroke"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: [0, 1, 1], opacity: [0, 0.45, 0] }}
                      transition={{
                        duration: 3.6,
                        times: [0, 0.7, 1],
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: i * 0.5,
                      }}
                    />
                  ),
                )}
              </svg>

              <div className="relative grid transform-3d gap-5 sm:grid-cols-2 lg:gap-x-16 lg:gap-y-14">
                {CARDS.map((card, i) => (
                  <Reveal key={card.key} delay={0.08 * i}>
                    {/* Idle float lives on an inner wrapper so the card keeps its own hover rotate/lift */}
                    <div
                      className={cn(
                        'h-full',
                        i % 2 === 0 ? 'float-slow' : 'float-slower [animation-delay:-2.5s]',
                      )}
                    >
                      <Tilt3D className="h-full rounded-2xl" max={8} lift={12}>
                        <article
                          className={cn(
                            'card-lift group rounded-2xl border border-line bg-white p-5 transition-transform',
                            card.rotate,
                            'lg:hover:rotate-0',
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={cn(
                                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110',
                                ACCENTS[card.accent],
                              )}
                            >
                              <card.icon className="size-5" />
                            </span>
                            <div className="min-w-0">
                              <h3 className="font-display text-base font-semibold tracking-tight text-ink">
                                {card.title}
                              </h3>
                              <p className="truncate text-xs text-ink-soft">{card.subtitle}</p>
                            </div>
                          </div>

                          {card.largeText && (
                            <div className="mt-3 rounded-xl border border-line bg-background px-3 py-2.5">
                              <p className="text-[15px] font-semibold leading-snug text-ink">
                                Please help me contact my family.
                              </p>
                              <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-ink-soft">
                                Sample scan page - large text
                              </p>
                            </div>
                          )}

                          {card.badge && (
                            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold text-accent-foreground">
                              <BadgeCheck className="size-3.5" />
                              {card.badge}
                            </p>
                          )}

                          {card.restricted && (
                            <ul className="mt-3 space-y-1.5">
                              {card.restricted.map((r) => (
                                <li key={r} className="flex items-center gap-2 text-xs text-ink-soft">
                                  <span className="h-1.5 w-1.5 rounded-full bg-danger-soft" />
                                  {r}
                                </li>
                              ))}
                            </ul>
                          )}

                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {card.chips.map((chip) => (
                              <span
                                key={chip}
                                className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-ink"
                              >
                                {chip}
                              </span>
                            ))}
                          </div>
                        </article>
                      </Tilt3D>
                    </div>
                  </Reveal>
                ))}

                {/* Family hub */}
                <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 hidden -translate-x-1/2 -translate-y-1/2 transform-3d lg:block">
                  <div className={cn(!reduce && 'sway-3d')}>
                    <Z depth={50}>
                      <div className="surface-glass float-slow flex h-16 w-16 items-center justify-center rounded-full shadow-[0_16px_36px_-14px_rgba(16,27,43,0.35)]">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white">
                          <ShieldCheck className="size-5" />
                        </span>
                      </div>
                    </Z>
                  </div>
                </div>
              </div>
            </div>
          </Scroll3DRotate>
        </Reveal>

        <div>
          <Reveal3D>
            <span className="inline-flex items-center rounded-full border border-brand/25 bg-mint px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-strong">
              Family safety
            </span>
            <h2 className="font-display text-3d mt-5 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Safety that fits every family member.
            </h2>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-ink-soft">
              One family dashboard, four very different needs. QRSafe adapts to
              each person - without ever weakening the privacy of the rest.
            </p>
          </Reveal3D>

          <div className="mt-8 space-y-6">
            {BENEFITS.map((b, i) => (
              <Reveal key={b.title} delay={0.1 + i * 0.06}>
                <div className="flex gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand/20 bg-gradient-to-br from-mint to-white text-brand">
                    <b.icon className="size-4.5" />
                  </span>
                  <div>
                    <h3 className="font-display text-base font-semibold tracking-tight text-ink">
                      {b.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{b.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
