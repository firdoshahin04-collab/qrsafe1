'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Eye,
  EyeOff,
  HeartPulse,
  Lock,
  MapPin,
  Phone,
  ServerCog,
  ShieldCheck,
  Tag,
  TriangleAlert,
  UserRound,
} from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { Parallax, Reveal, Tilt3D } from '@/components/shared/reveal'
import { SectionHeading } from '@/components/shared/section-heading'
import {
  ParallaxX,
  ScrollScale,
  SlideIn,
  Stagger,
  StaggerItem,
  WordReveal,
} from '@/components/shared/scroll-fx'
import { Float3D, Orbit3D, PerspectiveGrid, ScrollZoom } from '@/components/shared/scroll-3d'

type FieldKey = 'displayName' | 'category' | 'phone' | 'address' | 'medical'

interface FieldDef {
  key: FieldKey
  label: string
  hint: string
  sensitive?: boolean
  hiddenByDefault?: boolean
}

const FIELDS: FieldDef[] = [
  {
    key: 'displayName',
    label: 'Display name',
    hint: 'Shows who to contact. Low risk.',
  },
  {
    key: 'category',
    label: 'Item category',
    hint: 'Bag, laptop, ID card. Helps the finder help you.',
  },
  {
    key: 'phone',
    label: 'Phone number',
    hint: 'Direct call access. Moderate risk.',
    sensitive: true,
    hiddenByDefault: true,
  },
  {
    key: 'address',
    label: 'Home address',
    hint: 'Reveals where you live. High risk.',
    sensitive: true,
    hiddenByDefault: true,
  },
  {
    key: 'medical',
    label: 'Medical alert',
    hint: 'Allergies or conditions. Share only when it helps responders.',
  },
]

interface Preset {
  key: string
  label: string
  note: string
  values: Record<FieldKey, boolean> | null
}

const PRESETS: Preset[] = [
  {
    key: 'maximum',
    label: 'Maximum Privacy',
    note: 'Only your display name is visible - the safest setting for everyday items.',
    values: { displayName: true, category: false, phone: false, address: false, medical: false },
  },
  {
    key: 'standard',
    label: 'Standard Lost & Found',
    note: 'Name and item category only - enough for a finder to help, nothing more.',
    values: { displayName: true, category: true, phone: false, address: false, medical: false },
  },
  {
    key: 'emergency',
    label: 'Emergency Essentials',
    note: 'Adds phone and medical alert so responders can act fast. Your number becomes visible to anyone who scans.',
    values: { displayName: true, category: true, phone: true, address: false, medical: true },
  },
  {
    key: 'custom',
    label: 'Fully Custom',
    note: 'Your current mix is kept - adjust each toggle individually to build your own policy.',
    values: null,
  },
]

const PREVIEW_VALUES: Record<FieldKey, { label: string; value: string; icon: React.ComponentType<{ className?: string }> }> = {
  displayName: { label: 'Display name', value: 'Aarav Sharma', icon: UserRound },
  category: { label: 'Item category', value: 'Bag', icon: Tag },
  phone: { label: 'Phone number', value: '+91 98xxx xxxxx', icon: Phone },
  address: { label: 'Home address', value: 'B-14, Green Park, New Delhi', icon: MapPin },
  medical: { label: 'Medical alert', value: 'Mild peanut allergy', icon: HeartPulse },
}

const DEFAULT_STATE: Record<FieldKey, boolean> = {
  displayName: true,
  category: true,
  phone: false,
  address: false,
  medical: false,
}

export default function PrivacyDemo() {
  const [fields, setFields] = useState<Record<FieldKey, boolean>>(DEFAULT_STATE)
  const [pending, setPending] = useState<Preset | null>(null)
  const reduce = useReducedMotion()
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const applyPreset = (preset: Preset) => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setPending(preset)
    if (!preset.values) {
      timerRef.current = setTimeout(() => setPending(null), 2200)
      return
    }
    timerRef.current = setTimeout(() => {
      setFields(preset.values!)
      setPending(null)
    }, 1300)
  }

  const activePreset = PRESETS.find(
    (p) => p.values && JSON.stringify(p.values) === JSON.stringify(fields),
  )
  const sensitiveOn = FIELDS.filter((f) => f.sensitive && fields[f.key])

  return (
    <section id="privacy" className="relative isolate scroll-mt-24 overflow-hidden">
      {/* Soft violet nebula drifting behind the demo - purely decorative */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-32 -z-10 hidden lg:block"
      >
        <Parallax speed={28}>
          <div className="h-80 w-80 rounded-full bg-violet/15 blur-[110px]" />
        </Parallax>
      </div>
      {/* Soft teal nebula rising behind the controls - purely decorative */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-28 bottom-24 -z-10 hidden lg:block"
      >
        <ParallaxX speed={24}>
          <div className="h-72 w-72 rounded-full bg-brand/15 blur-[100px]" />
        </ParallaxX>
      </div>
      <div className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <SectionHeading
          eyebrow="Privacy Control"
          icon={Eye}
          title="Your identity."
          highlight="Your rules."
          subtitle="Try it now - flip the switches and watch exactly what a stranger would see when they scan your QR."
        />

        <PerspectiveGrid className="mt-12" tilt={10} from={0.94}>
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">
            {/* Owner controls */}
            <SlideIn from="left">
              <div className="fx-border-glow rounded-[26px] p-px">
                <div className="glass-strong rounded-[25px] p-6 sm:p-8">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand/15 text-sm font-bold text-brand">
                      AS
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">Aarav Sharma</p>
                      <p className="text-xs text-white/55">Office Backpack - QR-7F3K</p>
                    </div>
                    <span className="glass-chip ml-auto rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-brand">
                      Owner
                    </span>
                  </div>

                  <Stagger className="mt-6 divide-y divide-mktline">
                    {FIELDS.map((field) => {
                      const on = fields[field.key]
                      return (
                        <StaggerItem
                          key={field.key}
                          className="-mx-3 flex items-center gap-4 rounded-xl px-3 py-4 transition-colors duration-300 hover:bg-white/5"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-white/85">{field.label}</p>
                              {field.hiddenByDefault && !on && (
                                <span className="rounded-full border border-coral/30 bg-coral/15 px-2 py-0.5 text-[10px] font-medium text-coral">
                                  Hidden by default
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-white/50">{field.hint}</p>
                          </div>
                          <Switch
                            checked={on}
                            onCheckedChange={(v) => setFields((s) => ({ ...s, [field.key]: v }))}
                            aria-label={`Share ${field.label}`}
                            className="data-[state=checked]:bg-brand"
                          />
                        </StaggerItem>
                      )
                    })}
                  </Stagger>

                  <AnimatePresence>
                    {sensitiveOn.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-coral/40 bg-coral/10 px-3.5 py-3">
                          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-coral" />
                          <p className="text-xs font-medium leading-relaxed text-white/80">
                            {sensitiveOn.map((f) => f.label).join(' and ')}{' '}
                            will be visible to anyone who scans.
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="mt-6 border-t border-white/10 pt-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/50">
                      Privacy presets
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {PRESETS.map((preset) => (
                        <button
                          key={preset.key}
                          type="button"
                          onClick={() => applyPreset(preset)}
                          aria-pressed={activePreset?.key === preset.key}
                          className={cn(
                            'inline-flex h-10 items-center rounded-xl border px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                            activePreset?.key === preset.key
                              ? 'neon-teal border-brand bg-brand text-[#04121a]'
                              : 'glass-chip text-white/75 hover:border-brand/40 hover:text-white',
                          )}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                    <AnimatePresence mode="wait">
                      {pending && (
                        <motion.p
                          key={pending.key}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.25 }}
                          className="glass-chip mt-3 flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed text-white/75"
                        >
                          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-brand" />
                          <span>
                            <span className="font-semibold text-white">{pending.label}:</span> {pending.note}
                          </span>
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </SlideIn>

            {/* Finder preview */}
            <ScrollScale from={0.9} className="relative isolate mx-auto w-full max-w-sm">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-14 -top-10 -z-10 hidden lg:block"
              >
                <Orbit3D size={260} rings={1} duration={14} />
              </div>
              <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.14em] text-white/55">
                <WordReveal text="What a finder sees - updates live" />
              </p>
              <ScrollZoom from={0.9} blur={6}>
                <Tilt3D max={6} className="rounded-[2.5rem]">
                  <div className="dk relative rounded-[2.5rem] border border-white/10 bg-[#0a1424] p-2 shadow-[0_40px_90px_-34px_rgba(0,0,0,0.85)]">
                    <div className="overflow-hidden rounded-[2.15rem] bg-[#0a1424]">
                      <div className="flex items-center gap-2 border-b border-white/10 bg-white/5 px-4 py-2.5">
                        <Lock className="size-3.5 text-brand" />
                        <span className="text-[11px] font-medium text-white/60">
                          qrsafe.in/id/QR-7F3K
                        </span>
                        <span className="ml-auto text-[10px] font-semibold text-brand">
                          Verified
                        </span>
                      </div>

                      <div className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand/15 text-sm font-bold text-brand">
                            AS
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-white">
                              {fields.displayName ? 'Aarav Sharma' : 'Identity owner'}
                            </p>
                            <p className="text-[11px] text-white/50">This item belongs to</p>
                          </div>
                        </div>

                        <div className="mt-4 space-y-2">
                          {FIELDS.map((field) => {
                            const meta = PREVIEW_VALUES[field.key]
                            const on = fields[field.key]
                            const risky = on && !!field.sensitive
                            return (
                              <motion.div
                                layout
                                key={field.key}
                                transition={{ duration: 0.25 }}
                                className={cn(
                                  'flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors duration-300',
                                  on
                                    ? 'border-brand/30 bg-brand/10'
                                    : 'border-coral/30 bg-coral/10',
                                  risky && 'border-l-[3px] border-l-coral',
                                )}
                              >
                                <span
                                  className={cn(
                                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-300',
                                    on ? 'bg-brand/15 text-brand' : 'bg-coral/15 text-coral',
                                  )}
                                >
                                  <motion.span
                                    key={on ? 'on' : 'off'}
                                    initial={reduce ? false : { scale: 0.5, opacity: 0, rotate: -12 }}
                                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                                    transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                                    className="flex"
                                  >
                                    {on ? <meta.icon className="size-4" /> : <EyeOff className="size-4" />}
                                  </motion.span>
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="text-[11px] font-medium uppercase tracking-wide text-white/50">
                                    {meta.label}
                                  </p>
                                  <p
                                    className={cn(
                                      'truncate text-sm',
                                      on ? 'font-medium text-white/85' : 'italic text-coral/80',
                                    )}
                                  >
                                    <AnimatePresence mode="wait" initial={false}>
                                      <motion.span
                                        key={on ? 'visible' : 'hidden'}
                                        initial={reduce ? false : { opacity: 0, y: 4 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={reduce ? undefined : { opacity: 0, y: -4 }}
                                        transition={{ duration: 0.18 }}
                                        className={cn('block truncate', !on && 'blur-[2px]')}
                                      >
                                        {on ? meta.value : 'Hidden'}
                                      </motion.span>
                                    </AnimatePresence>
                                  </p>
                                </div>
                              </motion.div>
                            )
                          })}
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-2">
                          <span className="neon-teal flex h-10 items-center justify-center rounded-xl bg-brand text-xs font-semibold text-[#04121a]">
                            Report found
                          </span>
                          <span className="glass-chip flex h-10 items-center justify-center rounded-xl text-xs font-semibold text-white/80">
                            Message owner
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Tilt3D>
              </ScrollZoom>
            </ScrollScale>
          </div>
        </PerspectiveGrid>

        <Reveal delay={0.15} className="mx-auto mt-12 max-w-3xl">
          <Float3D y={6} rotate={0.8} duration={7} className="rounded-2xl">
            <div className="glass flex items-start gap-3 rounded-2xl px-5 py-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand">
                <ServerCog className="size-4.5" />
              </span>
              <p className="text-sm leading-relaxed text-white/70">
                On QRSafe, hidden data is <span className="font-semibold text-white">never sent</span> to the
                scanner&apos;s device - hiding is enforced on our servers, not in the
                browser.
              </p>
            </div>
          </Float3D>
        </Reveal>
      </div>
    </section>
  )
}
