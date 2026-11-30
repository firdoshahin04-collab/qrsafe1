'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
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
import { Reveal, Reveal3D, Tilt3D, Z } from '@/components/shared/reveal'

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
    <section id="privacy" className="night-section-alt scroll-mt-24">
      <div className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <Reveal3D className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full border border-brand/25 bg-brand/15 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">
            Privacy controls
          </span>
          <h2 className="text-3d-night font-display mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Your identity. <span className="text-aurora">Your rules.</span>
          </h2>
          <p className="mt-4 text-base leading-relaxed text-white/60">
            Try it now - flip the switches and watch exactly what a stranger
            would see when they scan your QR.
          </p>
        </Reveal3D>

        <div className="mt-12 grid gap-8 lg:grid-cols-2 lg:gap-10">
          {/* Owner controls */}
          <Reveal>
            <div className="relative">
              {/* Soft glow behind the demo card */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-[2.4rem] bg-gradient-to-br from-brand/15 via-cyan/10 to-transparent opacity-80 blur-2xl"
              />
              {/* Gradient border ring */}
              <div className="relative rounded-[calc(1.5rem+2px)] bg-gradient-to-br from-brand/55 via-cyan/35 to-white/10 p-[2px] shadow-[0_24px_70px_-34px_rgba(0,0,0,0.7)]">
                <div className="night-card rounded-3xl p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand/15 text-sm font-bold text-brand">
                  AS
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">Aarav Sharma</p>
                  <p className="text-xs text-white/60">Office Backpack - QR-7F3K</p>
                </div>
                <span className="ml-auto rounded-full bg-white/[0.06] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white/70">
                  Owner
                </span>
              </div>

              <div className="mt-6 divide-y divide-white/10">
                {FIELDS.map((field) => {
                  const on = fields[field.key]
                  return (
                    <div
                      key={field.key}
                      className="-mx-3 flex items-center gap-4 rounded-xl px-3 py-4 transition-colors duration-300 hover:bg-white/[0.04]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-white">{field.label}</p>
                          {field.hiddenByDefault && !on && (
                            <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-white/50">
                              Hidden by default
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-white/55">{field.hint}</p>
                      </div>
                      <Switch
                        checked={on}
                        onCheckedChange={(v) => setFields((s) => ({ ...s, [field.key]: v }))}
                        aria-label={`Share ${field.label}`}
                        className="data-[state=checked]:bg-brand"
                      />
                    </div>
                  )
                })}
              </div>

              <AnimatePresence>
                {sensitiveOn.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-warn/50 bg-warn/10 px-3.5 py-3">
                      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warn" />
                      <p className="text-xs font-medium leading-relaxed text-white/90">
                        {sensitiveOn.map((f) => f.label).join(' and ')}{' '}
                        will be visible to anyone who scans.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mt-6 border-t border-white/10 pt-5">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/60">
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
                        'inline-flex h-10 items-center rounded-full border px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                        activePreset?.key === preset.key
                          ? 'border-brand bg-brand text-white'
                          : 'border-white/10 bg-white/[0.06] text-white/70 hover:border-brand/40 hover:text-white',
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
                      className="mt-3 flex items-start gap-2 rounded-xl bg-white/[0.06] px-3.5 py-2.5 text-xs leading-relaxed text-white/80"
                    >
                      <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-brand" />
                      <span>
                        <span className="font-semibold">{pending.label}:</span> {pending.note}
                      </span>
                    </motion.p>
                  )}
                </AnimatePresence>
                </div>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Finder preview */}
          <Reveal delay={0.1}>
            <Tilt3D max={9} lift={16} className="mx-auto w-full max-w-sm">
              <div className="ground-shadow relative pb-2 [transform-style:preserve-3d]">
                {/* Accent orbit ring behind the mock (desktop only) */}
                <div
                  aria-hidden="true"
                  className="orbit-3d pointer-events-none absolute -right-14 top-24 hidden h-72 w-72 rounded-full border-2 border-violet/25 lg:block"
                />
                <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.14em] text-white/60">
                  What a finder sees - updates live
                </p>
                <div className="relative rounded-[2.5rem] border border-white/10 bg-gradient-to-b from-white/[0.08] to-white/[0.03] p-2 shadow-[0_40px_80px_-34px_rgba(0,0,0,0.7)] [transform-style:preserve-3d]">
                  <Z depth={34}>
                    <div className="overflow-hidden rounded-[2.15rem] bg-white">
                  <div className="flex items-center gap-2 bg-secondary px-4 py-2.5">
                    <Lock className="size-3.5 text-good" />
                    <span className="text-[11px] font-medium text-ink-soft">
                      qrsafe.in/id/QR-7F3K
                    </span>
                    <span className="ml-auto text-[10px] font-semibold text-brand-strong">
                      Verified
                    </span>
                  </div>

                  <div className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-mint text-sm font-bold text-brand-strong">
                        AS
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {fields.displayName ? 'Aarav Sharma' : 'Identity owner'}
                        </p>
                        <p className="text-[11px] text-ink-soft">This item belongs to</p>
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
                              risky
                                ? 'border-danger-soft/50 bg-danger-soft/5 border-l-[3px] border-l-danger-soft'
                                : on
                                  ? 'border-line bg-background'
                                  : 'border-dashed border-line/80 bg-white',
                            )}
                          >
                            <span
                              className={cn(
                                'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-300',
                                on ? 'bg-mint text-brand-strong' : 'bg-secondary text-ink-soft',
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
                              <p className="text-[11px] font-medium uppercase tracking-wide text-ink-soft">
                                {meta.label}
                              </p>
                              <p
                                className={cn(
                                  'truncate text-sm',
                                  on ? 'font-medium text-ink' : 'italic text-ink-soft/70',
                                )}
                              >
                                <AnimatePresence mode="wait" initial={false}>
                                  <motion.span
                                    key={on ? 'visible' : 'hidden'}
                                    initial={reduce ? false : { opacity: 0, y: 4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={reduce ? undefined : { opacity: 0, y: -4 }}
                                    transition={{ duration: 0.18 }}
                                    className="block truncate"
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
                      <span className="flex h-10 items-center justify-center rounded-xl bg-brand text-xs font-semibold text-white">
                        Report found
                      </span>
                      <span className="flex h-10 items-center justify-center rounded-xl border border-line bg-white text-xs font-semibold text-ink">
                        Message owner
                      </span>
                    </div>
                  </div>
                    </div>
                  </Z>
                </div>

                {/* Floating chips pop above the screen in 3D */}
                <Z depth={60} className="pointer-events-none absolute -right-5 top-24 hidden sm:block">
                  <div
                    aria-hidden="true"
                    className="float-slow night-glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-semibold text-white shadow-[0_14px_30px_-14px_rgba(0,0,0,0.7)]"
                  >
                    <ShieldCheck className="size-3.5 text-good" />
                    Server-side redaction
                  </div>
                </Z>
                <Z depth={60} className="pointer-events-none absolute -left-6 bottom-24 hidden sm:block">
                  <div
                    aria-hidden="true"
                    className="float-slower night-glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-semibold text-white shadow-[0_14px_30px_-14px_rgba(0,0,0,0.7)]"
                  >
                    <Lock className="size-3.5 text-brand" />
                    Live preview
                  </div>
                </Z>
              </div>
            </Tilt3D>
          </Reveal>
        </div>

        <Reveal delay={0.15} className="mx-auto mt-12 max-w-3xl">
          <div className="night-card flex items-start gap-3 rounded-2xl px-5 py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand">
              <ServerCog className="size-4.5" />
            </span>
            <p className="text-sm leading-relaxed text-white/80">
              On QRSafe, hidden data is <span className="font-semibold">never sent</span> to the
              scanner&apos;s device - hiding is enforced on our servers, not in the
              browser.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
