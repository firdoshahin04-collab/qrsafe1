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
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Parallax, Tilt3D } from '@/components/shared/reveal'
import { SectionHeading } from '@/components/shared/section-heading'
import {
  ClipReveal,
  ParallaxX,
  ScrollScale,
  SlideIn,
  Stagger,
  StaggerItem,
} from '@/components/shared/scroll-fx'
import { Float3D, Orbit3D } from '@/components/shared/scroll-3d'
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
  mint: 'bg-brand/15 text-brand',
  warn: 'bg-gold/15 text-gold',
  cyan: 'bg-cyan/15 text-cyan',
  soft: 'bg-white/10 text-white/70',
}

const CONNECTORS = [
  'M50 50 L10 8',
  'M50 50 L90 8',
  'M50 50 L10 92',
  'M50 50 L90 92',
]

const BENEFITS: Array<{ icon: LucideIcon; title: string; text: string; accent: string }> = [
  {
    icon: KeyRound,
    title: 'Per-member permissions',
    text: 'Decide exactly what each member can view, edit or receive - down to individual fields.',
    accent: 'bg-brand/15 text-brand',
  },
  {
    icon: BadgeCheck,
    title: 'Guardian approvals for children',
    text: "Any change to a child's identity requires guardian sign-off before it goes live.",
    accent: 'bg-violet/15 text-violet',
  },
  {
    icon: Type,
    title: 'Elder-friendly large-text pages',
    text: 'Scan pages for seniors scale text up and simplify choices, in the language they prefer.',
    accent: 'bg-cyan/15 text-cyan',
  },
]

export default function FamilySafety() {
  const reduce = useReducedMotion()

  return (
    <section id="family-safety" className="relative isolate scroll-mt-24 overflow-hidden">
      {/* Decorative violet nebula behind the family diagram - purely decorative */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-28 top-40 -z-10 hidden lg:block"
      >
        <ParallaxX speed={30}>
          <div className="h-80 w-80 rounded-full bg-violet/15 blur-[110px]" />
        </ParallaxX>
      </div>
      {/* Decorative teal nebula behind the benefits copy - purely decorative */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-24 -z-10 hidden lg:block"
      >
        <Parallax speed={28}>
          <div className="h-72 w-72 rounded-full bg-brand/15 blur-[100px]" />
        </Parallax>
      </div>
      <div className="mx-auto grid w-full max-w-7xl items-center gap-14 px-4 py-20 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-28">
        <ScrollScale from={0.9}>
          <ClipReveal className="-m-4 p-4">
            <div className="relative">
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

            <Stagger className="relative grid gap-5 sm:grid-cols-2 lg:gap-x-16 lg:gap-y-14">
              {CARDS.map((card, i) => {
                const avatar = (
                  <span
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110',
                      ACCENTS[card.accent],
                    )}
                  >
                    <card.icon className="size-5" />
                  </span>
                )
                return (
                  <StaggerItem key={card.key} className="h-full will-change-transform">
                    {/* Idle float lives on an inner wrapper so the card keeps its own hover tilt */}
                    <div
                      className={cn(
                        'h-full',
                        i % 2 === 0 ? 'float-slow' : 'float-slower [animation-delay:-2.5s]',
                      )}
                    >
                      <Tilt3D max={7} className="h-full rounded-2xl">
                        <article
                          className={cn(
                            'glass glass-hover group h-full rounded-2xl p-5',
                            card.rotate,
                            'lg:hover:rotate-0',
                          )}
                        >
                          <div className="flex items-center gap-3">
                            {/* Gentle 3D float on two avatar chips only — cards keep their clean stagger */}
                            {i === 0 ? (
                              <Float3D duration={6} delay={0} y={6} rotate={2} className="shrink-0">
                                {avatar}
                              </Float3D>
                            ) : i === 2 ? (
                              <Float3D duration={7.5} delay={0.8} y={6} rotate={-2} className="shrink-0">
                                {avatar}
                              </Float3D>
                            ) : (
                              avatar
                            )}
                            <div className="min-w-0">
                              <h3 className="font-display text-base font-semibold tracking-tight text-white">
                                {card.title}
                              </h3>
                              <p className="truncate text-xs text-white/50">{card.subtitle}</p>
                            </div>
                          </div>

                          {card.largeText && (
                            <div className="mt-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
                              <p className="text-[15px] font-semibold leading-snug text-white/85">
                                Please help me contact my family.
                              </p>
                              <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-white/45">
                                Sample scan page - large text
                              </p>
                            </div>
                          )}

                          {card.badge && (
                            <p className="glass-chip neon-violet mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold text-violet">
                              <BadgeCheck className="size-3.5" />
                              {card.badge}
                            </p>
                          )}

                          {card.restricted && (
                            <ul className="mt-3 space-y-1.5">
                              {card.restricted.map((r) => (
                                <li key={r} className="flex items-center gap-2 text-xs text-white/55">
                                  <span className="h-1.5 w-1.5 rounded-full bg-coral" />
                                  {r}
                                </li>
                              ))}
                            </ul>
                          )}

                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {card.chips.map((chip) => (
                              <span
                                key={chip}
                                className="glass-chip rounded-full px-2.5 py-1 text-[11px] font-medium text-white/70"
                              >
                                {chip}
                              </span>
                            ))}
                          </div>
                        </article>
                      </Tilt3D>
                    </div>
                  </StaggerItem>
                )
              })}

              {/* Family hub — avatar framed by a slow 3D orbit of brand rings (desktop only) */}
              <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 hidden -translate-x-1/2 -translate-y-1/2 lg:block">
                <Orbit3D size={300} rings={2} duration={18} className="pointer-events-none">
                  <div className="glass-strong float-slow flex h-16 w-16 items-center justify-center rounded-full neon-teal">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-[#04121a]">
                      <ShieldCheck className="size-5" />
                    </span>
                  </div>
                </Orbit3D>
              </div>
            </Stagger>
            </div>
          </ClipReveal>
        </ScrollScale>

        <div>
          <SlideIn from="left">
            <SectionHeading
              align="left"
              eyebrow="Family Safety"
              icon={Users}
              title="Safety that fits every"
              highlight="family member."
              subtitle="One family dashboard, four very different needs. QRSafe adapts to each person - without ever weakening the privacy of the rest."
            />
          </SlideIn>

          <div className="mt-8 space-y-6">
            {BENEFITS.map((b, i) => (
              <SlideIn key={b.title} from="left" delay={0.1 + i * 0.08}>
                <div className="glass glass-hover flex gap-4 rounded-2xl p-4 sm:p-5">
                  <span
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                      b.accent,
                    )}
                  >
                    <b.icon className="size-4.5" />
                  </span>
                  <div>
                    <h3 className="font-display text-base font-semibold tracking-tight text-white">
                      {b.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-white/60">{b.text}</p>
                  </div>
                </div>
              </SlideIn>
            ))}
          </div>

          <div className="fx-divider mt-9 max-w-md" aria-hidden="true" />
        </div>
      </div>
    </section>
  )
}
