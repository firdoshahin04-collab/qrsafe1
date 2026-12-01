'use client'

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
  HeartPulse,
  ImageIcon,
  Info,
  Loader2,
  Lock,
  Mail,
  MapPin,
  MessageSquareLock,
  PauseCircle,
  Phone,
  PhoneOff,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  X,
} from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { apiPost, useApi } from '@/lib/use-api'
import { cn } from '@/lib/utils'
import { Reveal3D, Stagger, StaggerItem, Tilt3D } from '@/components/shared/reveal'

/* ------------------------------------------------------------------ */
/* Types (mirror of the scan API contract - only approved fields exist) */
/* ------------------------------------------------------------------ */

interface PublicProfile {
  ref: string
  purpose: string
  purposeLabel?: string
  theme: string
  accent: string
  language: string
  fields: {
    publicName?: unknown
    category?: unknown
    photo?: unknown
    description?: unknown
    language?: unknown
    instructions?: unknown
    medicalAlert?: unknown
  }
  customFields?: Array<{
    key: string
    label: string
    value: string
    kind: 'text' | 'textarea' | 'tel' | 'email' | 'url' | 'select' | 'number'
    section: string
    channel?: 'call' | 'mail' | 'open'
  }>
  actions: Record<string, boolean>
  domain: { official: boolean; host: string }
}

interface EmergencyContact {
  name: string
  relation: string
  verified: boolean
  availability: string
  maskedPhone: string | null
}

interface ScanResponse {
  state: 'ACTIVE' | 'PAUSED' | 'REVOKED' | 'NOT_FOUND'
  profile?: PublicProfile
  emergency?: {
    personName?: string
    instructions?: string | null
    medicalAlert?: string | null
    contacts?: EmergencyContact[]
  } | null
  theme?: string
  language?: string
  message?: string
}

/* ------------------------------------------------------------------ */
/* i18n - a handful of strings, EN / HI                                */
/* ------------------------------------------------------------------ */

type Lang = 'en' | 'hi'

const STRINGS = {
  en: {
    verified: 'QRSafe verified',
    verifiedHost: 'Verified domain',
    exit: 'Exit',
    closeAnytime: 'You can close this page anytime.',
    thanksTitle: 'Thank you for helping.',
    thanksSub: 'Someone may be looking for this item.',
    displayName: 'Display name',
    ownerInstructions: 'Instructions from the owner',
    reportFound: 'Report Found Item',
    messageOwner: 'Message Owner Securely',
    sendReport: 'Send report',
    sendMessage: 'Send message',
    reportSent: 'Report sent securely. The owner has been notified.',
    messageSent: 'Message sent. Your details stay private.',
    whatHappened: 'What did you find?',
    placeFound: 'Where did you find it?',
    foundAt: 'When did you find it?',
    yourContact: 'Your contact (optional)',
    addPhoto: 'Add a photo (optional)',
    optional: 'optional',
    emergency: 'Emergency',
    call: 'Call',
    message: 'Message',
    revealApproval: 'Reveal via owner approval',
    paused: 'This identity is temporarily paused by its owner.',
    inactive: 'This QR code is no longer active or could not be recognised.',
    inactiveHint: 'If you believe this is a mistake, contact QRSafe support.',
    couldNotLoad: 'This page could not be loaded. Check your connection and try again.',
    retry: 'Try again',
    privacyNote: 'Only what the owner approved is shown. Private details are never exposed.',
    verifiedContact: 'Verified',
    back: 'Back',
    cancel: 'Cancel',
  },
  hi: {
    verified: 'QRSafe सत्यापित',
    verifiedHost: 'सत्यापित डोमेन',
    exit: 'बाहर निकलें',
    closeAnytime: 'आप यह पेज कभी भी बंद कर सकते हैं।',
    thanksTitle: 'मदद के लिए धन्यवाद।',
    thanksSub: 'कोई शायद इस चीज़ को ढूंढ रहा है।',
    displayName: 'प्रदर्शित नाम',
    ownerInstructions: 'मालिक के निर्देश',
    reportFound: 'मिलने की सूचना दें',
    messageOwner: 'मालिक को सुरक्षित संदेश भेजें',
    sendReport: 'सूचना भेजें',
    sendMessage: 'संदेश भेजें',
    reportSent: 'सूचना सुरक्षित भेज दी गई। मालिक को सूचित कर दिया गया है।',
    messageSent: 'संदेश भेज दिया गया। आपकी जानकारी गोपनीय रहेगी।',
    whatHappened: 'आपको क्या मिला?',
    placeFound: 'यह कहाँ मिला?',
    foundAt: 'कब मिला?',
    yourContact: 'आपका संपर्क (वैकल्पिक)',
    addPhoto: 'फ़ोटो जोड़ें (वैकल्पिक)',
    optional: 'वैकल्पिक',
    emergency: 'आपातकाल',
    call: 'कॉल करें',
    message: 'संदेश',
    revealApproval: 'मालिक की स्वीकृति से नंबर देखें',
    paused: 'इस पहचान को मालिक ने अस्थायी रूप से रोका है।',
    inactive: 'यह QR कोड अब सक्रिय नहीं है या पहचाना नहीं जा सका।',
    inactiveHint: 'अगर यह गलती लगती है, तो QRSafe सहायता से संपर्क करें।',
    couldNotLoad: 'यह पेज लोड नहीं हो सका. कनेक्शन जाँचें और फिर कोशिश करें।',
    retry: 'फिर कोशिश करें',
    privacyNote: 'केवल वही दिखाया जाता है जिसे मालिक ने मंज़ूरी दी है। निजी जानकारी कभी नहीं दिखती।',
    verifiedContact: 'सत्यापित',
    back: 'वापस',
    cancel: 'रद्द करें',
  },
}

type Copy = typeof STRINGS.en

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const FALLBACK_ACCENT = '#12B8A6'

/** Section metadata for the systematic scan page layout. */
const SECTION_META: Record<string, { label: string; Icon: typeof Info }> = {
  identity: { label: 'Identity', Icon: BadgeCheck },
  details: { label: 'Details', Icon: Info },
  contact: { label: 'Contact', Icon: Phone },
  situation: { label: 'Situation', Icon: MapPin },
  medical: { label: 'Medical', Icon: HeartPulse },
  extra: { label: 'Extras', Icon: Sparkles },
}

function PurposeChip({ purposeLabel, accent }: { purposeLabel?: string; accent: string }) {
  if (!purposeLabel) return null
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide"
      style={{ backgroundColor: `${accent}1A`, color: accent }}
    >
      <ShieldCheck className="h-3 w-3" aria-hidden /> {purposeLabel}
    </span>
  )
}

/**
 * Groups server-approved detail fields into neat, icon-led sections with
 * tap-to-call / mail / open shortcuts. Values come ONLY from the approved
 * payload - nothing else is rendered.
 */
function SectionedFields({ customFields, accent }: { customFields?: PublicProfile['customFields']; accent: string }) {
  const fields = customFields ?? []
  if (fields.length === 0) return null
  const grouped: Array<{ key: string; label: string; Icon: typeof Info; items: NonNullable<PublicProfile['customFields']> }> = []
  for (const f of fields) {
    const meta = SECTION_META[f.section] ?? { label: 'Details', Icon: Info }
    let bucket = grouped.find((g) => g.key === f.section)
    if (!bucket) {
      bucket = { key: f.section, label: meta.label, Icon: meta.Icon, items: [] }
      grouped.push(bucket)
    }
    bucket.items.push(f)
  }
  return (
    <div className="space-y-4">
      {grouped.map((g) => (
        <section key={g.key} className="overflow-hidden rounded-2xl border border-line bg-white" aria-label={g.label}>
          <div className="flex items-center gap-2 border-b border-line bg-secondary/50 px-4 py-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-md" style={{ backgroundColor: `${accent}1A`, color: accent }}>
              <g.Icon className="h-3.5 w-3.5" aria-hidden />
            </span>
            <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">{g.label}</p>
          </div>
          <dl className="divide-y divide-line">
            {g.items.map((item) => (
              <div key={item.key} className="px-4 py-3">
                <dt className="text-[13px] text-ink-soft">{item.label}</dt>
                <dd className="mt-1 break-words text-[16px] font-medium leading-snug text-ink">{item.value}</dd>
                {item.channel === 'call' ? (
                  <a
                    href={`tel:${item.value.replace(/[^+\d]/g, '')}`}
                    className="mt-2.5 inline-flex min-h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white"
                    style={{ backgroundColor: accent }}
                    aria-label={`Call ${item.label}`}
                  >
                    <Phone className="h-4 w-4" aria-hidden /> Call now
                  </a>
                ) : item.channel === 'mail' ? (
                  <a
                    href={`mailto:${item.value}`}
                    className="mt-2.5 inline-flex min-h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink"
                    aria-label={`Email ${item.label}`}
                  >
                    <Mail className="h-4 w-4" aria-hidden /> Send email
                  </a>
                ) : item.channel === 'open' && /^https?:\/\//i.test(item.value) ? (
                  <a
                    href={item.value}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="mt-2.5 inline-flex min-h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink"
                    aria-label={`Open ${item.label}`}
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden /> Open link
                  </a>
                ) : null}
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  )
}

function safeAccent(accent: string | undefined): string {
  return accent && /^#[0-9a-fA-F]{3,8}$/.test(accent) ? accent : FALLBACK_ACCENT
}

/** Subtle background tint per owner-chosen theme (never heavy). */
function themeSurfaceClass(theme: string | undefined): string {
  switch (theme) {
    case 'friendly':
      return 'bg-[#fdf9f1]'
    case 'emergency':
      return 'bg-[#fdf6f4]'
    case 'professional':
      return 'bg-white'
    case 'minimal':
      return 'bg-white'
    case 'accessible':
    case 'high_contrast':
      return 'bg-white'
    default:
      return 'bg-white'
  }
}

/** Accessible themes temporarily raise root-level readability (restored on exit). */
function useThemeAccessibility(theme: string | undefined) {
  useEffect(() => {
    const root = document.documentElement
    const hadLargeText = root.classList.contains('a11y-large-text')
    const hadHighContrast = root.classList.contains('a11y-high-contrast')
    if (theme === 'accessible') root.classList.add('a11y-large-text')
    if (theme === 'high_contrast') root.classList.add('a11y-high-contrast')
    return () => {
      // Only strip what this scan session introduced; user-stored prefs persist.
      if (!hadLargeText) root.classList.remove('a11y-large-text')
      if (!hadHighContrast) root.classList.remove('a11y-high-contrast')
    }
  }, [theme])
}

function localDateTimeValue(): string {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

/** Downscale + re-encode a picked photo to a data URL of at most ~200 KB. */
async function compressPhoto(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read the photo'))
    reader.readAsDataURL(file)
  })
  if (dataUrl.length < 180_000) return dataUrl

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Could not read the photo'))
    image.src = dataUrl
  })
  const maxDim = 1024
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(img.width * scale))
  canvas.height = Math.max(1, Math.max(1, Math.round(img.height * scale)))
  const ctx = canvas.getContext('2d')
  if (!ctx) return dataUrl
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  let quality = 0.8
  let out = canvas.toDataURL('image/jpeg', quality)
  while (out.length > 200_000 && quality > 0.3) {
    quality -= 0.15
    out = canvas.toDataURL('image/jpeg', quality)
  }
  return out
}

function availabilityLabel(availability: string): { label: string; tone: string } {
  switch (availability) {
    case 'AVAILABLE':
      return { label: 'Available now', tone: 'border-emerald-200 bg-emerald-50 text-emerald-700' }
    case 'EMERGENCY_ONLY':
      return { label: 'Emergency only', tone: 'border-amber-200 bg-amber-50 text-amber-700' }
    default:
      return {
        label: availability.replaceAll('_', ' ').toLowerCase(),
        tone: 'border-line bg-secondary text-ink-soft',
      }
  }
}

/* ------------------------------------------------------------------ */
/* Root component                                                      */
/* ------------------------------------------------------------------ */

export default function ScanExperience({ token }: { token: string }) {
  const exitScan = useAppStore((s) => s.exitScan)
  const { data, error, loading, refresh } = useApi<ScanResponse>(`/api/public/scan/${token}`)

  // Language defaults to the owner-approved profile language; the toggle overrides.
  const source = data?.profile?.language ?? data?.language
  const serverLang: Lang = source === 'hi' ? 'hi' : 'en'
  const [langOverride, setLangOverride] = useState<Lang | null>(null)
  const lang: Lang = langOverride ?? serverLang
  const t: Copy = STRINGS[lang]

  const theme = data?.profile?.theme ?? data?.theme
  useThemeAccessibility(theme)

  const surface = themeSurfaceClass(theme)

  let body: React.ReactNode
  if (loading && !data) {
    body = (
      <div className="flex flex-1 items-center justify-center" role="status" aria-label="Loading">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-ink-soft/20 border-t-brand" />
      </div>
    )
  } else if (error) {
    body = (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <TriangleAlert className="mb-3 h-8 w-8 text-warn" aria-hidden />
        <p className="font-medium text-ink">{t.couldNotLoad}</p>
        <button
          onClick={refresh}
          className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl px-5 text-sm font-medium text-white"
          style={{ backgroundColor: FALLBACK_ACCENT }}
        >
          <RotateCcw className="h-4 w-4" aria-hidden /> {t.retry}
        </button>
      </div>
    )
  } else if (!data) {
    body = null
  } else if (data.state === 'ACTIVE' && data.profile && data.profile.purpose === 'EMERGENCY' && data.emergency) {
    body = (
      <EmergencyBody
        t={t}
        lang={lang}
        onLangChange={setLangOverride}
        profile={data.profile}
        emergency={data.emergency}
      />
    )
  } else if (data.state === 'ACTIVE' && data.profile) {
    body = <FinderBody t={t} lang={lang} onLangChange={setLangOverride} profile={data.profile} token={token} />
  } else if (data.state === 'PAUSED') {
    body = (
      <StateBody
        icon={<PauseCircle className="h-9 w-9 text-ink-soft" aria-hidden />}
        title={t.paused}
      />
    )
  } else {
    // REVOKED, NOT_FOUND and any unexpected shape look identical (no enumeration).
    body = (
      <StateBody
        icon={<ShieldCheck className="h-9 w-9 text-ink-soft" aria-hidden />}
        title={t.inactive}
        description={t.inactiveHint}
      />
    )
  }

  return (
    <div className={cn('flex min-h-dvh w-full flex-col', surface)}>
      <ScanHeader host={data?.profile?.domain.host} t={t} onExit={exitScan} />
      {body}
      <footer className="px-5 pb-6 pt-2 text-center">
        <p className="text-[11px] leading-relaxed text-ink-soft">{t.closeAnytime}</p>
      </footer>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Header - domain authenticity + exit (in-app demo affordance)        */
/* ------------------------------------------------------------------ */

function ScanHeader({ host, t, onExit }: { host?: string; t: Copy; onExit: () => void }) {
  return (
    <header className="flex items-start justify-between gap-3 px-4 pb-2 pt-4" role="banner">
      <div className="min-w-0">
        <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="truncate">{t.verified}</span>
        </span>
        {host ? (
          <p className="mt-1.5 truncate pl-1 text-[11px] text-ink-soft">
            {t.verifiedHost}: <span className="font-medium text-ink">{host}</span>
          </p>
        ) : null}
      </div>
      <button
        onClick={onExit}
        className="shrink-0 rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold text-ink-soft hover:text-ink"
        aria-label={t.exit}
      >
        {t.exit}
      </button>
    </header>
  )
}

function LanguageToggle({ lang, onChange }: { lang: Lang; onChange: (l: Lang) => void }) {
  return (
    <div className="inline-flex items-center rounded-full border border-line bg-white p-0.5" role="group" aria-label="Language">
      {(['en', 'hi'] as Lang[]).map((l) => (
        <button
          key={l}
          onClick={() => onChange(l)}
          aria-pressed={lang === l}
          className={cn(
            'min-h-9 rounded-full px-3.5 text-xs font-semibold transition-colors',
            lang === l ? 'bg-ink text-white' : 'text-ink-soft'
          )}
        >
          {l === 'en' ? 'EN' : 'हिं'}
        </button>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Neutral states (PAUSED / REVOKED / NOT_FOUND)                       */
/* ------------------------------------------------------------------ */

function StateBody({ icon, title, description }: { icon: React.ReactNode; title: string; description?: string }) {
  return (
    <main className="flex flex-1 items-center justify-center px-6">
      <Reveal3D className="w-full max-w-sm">
        <div className="w-full max-w-sm rounded-3xl border border-line bg-white px-6 py-10 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-secondary">{icon}</div>
          <p className="font-display text-lg font-semibold leading-snug text-ink">{title}</p>
          {description ? <p className="mt-2 text-sm leading-relaxed text-ink-soft">{description}</p> : null}
        </div>
      </Reveal3D>
    </main>
  )
}

/* ------------------------------------------------------------------ */
/* Finder view - LOST_ITEM / PERSONAL                                  */
/* ------------------------------------------------------------------ */

type Mode = 'idle' | 'report_form' | 'report_done' | 'message_form' | 'message_done'

function FinderBody({
  t,
  lang,
  onLangChange,
  profile,
  token,
}: {
  t: Copy
  lang: Lang
  onLangChange: (l: Lang) => void
  profile: PublicProfile
  token: string
}) {
  const f = profile.fields
  const accent = safeAccent(profile.accent)
  const canReport = profile.actions.foundReport !== false
  const canMessage = profile.actions.secureMessage === true

  const [mode, setMode] = useState<Mode>('idle')
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 pb-4">
      <div className="flex justify-end pb-1">
        <LanguageToggle lang={lang} onChange={onLangChange} />
      </div>

      {mode === 'report_done' ? (
        <SuccessCard icon={<CheckCircle2 className="h-10 w-10 text-good" aria-hidden />} text={t.reportSent} />
      ) : mode === 'message_done' ? (
        <SuccessCard icon={<CheckCircle2 className="h-10 w-10 text-good" aria-hidden />} text={t.messageSent} />
      ) : mode === 'report_form' ? (
        <ReportForm t={t} token={token} accent={accent} onDone={() => setMode('report_done')} onCancel={() => setMode('idle')} />
      ) : mode === 'message_form' ? (
        <MessageForm t={t} token={token} accent={accent} onDone={() => setMode('message_done')} onCancel={() => setMode('idle')} />
      ) : (
        <Reveal3D>
          <div className="space-y-5">
            {/* Hero */}
            <Tilt3D max={5}>
              <div className="pt-3">
                <PurposeChip purposeLabel={profile.purposeLabel} accent={accent} />
                <h1 className="font-display mt-2 text-[28px] font-semibold leading-tight tracking-tight text-ink">
                  {t.thanksTitle}
                </h1>
                <p className="mt-1.5 text-[15px] text-ink-soft">{t.thanksSub}</p>
              </div>
            </Tilt3D>

            {/* Approved fields only */}
            {typeof f.photo === 'string' && f.photo ? (
              <img
                src={f.photo}
                alt="Item photo shared by the owner"
                className="max-h-72 w-full rounded-2xl border border-line object-cover"
              />
            ) : null}

            {typeof f.publicName === 'string' && f.publicName ? (
              <InfoRow label={t.displayName} value={f.publicName} />
            ) : null}

            {typeof f.category === 'string' && f.category ? (
              <span className="inline-flex items-center rounded-full border border-line bg-secondary px-3.5 py-1.5 text-sm font-medium capitalize text-ink">
                {f.category.replaceAll('_', ' ')}
              </span>
            ) : null}

            {typeof f.description === 'string' && f.description ? (
              <p className="break-words text-[15px] leading-relaxed text-ink">{f.description}</p>
            ) : null}

            {typeof f.medicalAlert === 'string' && f.medicalAlert ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[15px] text-amber-900">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warn" aria-hidden />
                <span className="break-words">{f.medicalAlert}</span>
              </div>
            ) : null}

            {typeof f.instructions === 'string' && f.instructions ? (
              <section className="rounded-2xl border border-line bg-white p-4" aria-label={t.ownerInstructions}>
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{t.ownerInstructions}</p>
                <p className="mt-2 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink">{f.instructions}</p>
              </section>
            ) : null}

            {/* Owner-approved detail sections - systematic, grouped display */}
            <SectionedFields customFields={profile.customFields} accent={accent} />

            {/* Actions */}
            <Stagger>
              <div className="space-y-2.5 pt-1">
                {canReport ? (
                  <StaggerItem>
                    <button
                      onClick={() => setMode('report_form')}
                      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-semibold text-white transition-opacity active:opacity-90"
                      style={{ backgroundColor: accent }}
                    >
                      <BadgeCheck className="h-5 w-5" aria-hidden /> {t.reportFound}
                    </button>
                  </StaggerItem>
                ) : null}
                {canMessage ? (
                  <StaggerItem>
                    <button
                      onClick={() => setMode('message_form')}
                      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-line bg-white text-base font-semibold text-ink"
                    >
                      <MessageSquareLock className="h-5 w-5 text-ink-soft" aria-hidden /> {t.messageOwner}
                    </button>
                  </StaggerItem>
                ) : null}
              </div>
            </Stagger>

            <p className="pb-2 text-center text-[12px] leading-relaxed text-ink-soft">{t.privacyNote}</p>
          </div>
        </Reveal3D>
      )}
    </main>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-line bg-white px-4 py-3">
      <span className="shrink-0 text-sm text-ink-soft">{label}</span>
      <span className="break-words text-right text-[15px] font-medium text-ink">{value}</span>
    </div>
  )
}

function SuccessCard({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <Reveal3D className="flex flex-col items-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">{icon}</div>
        <p className="mt-5 max-w-xs font-display text-lg font-semibold leading-snug text-ink">{text}</p>
      </Reveal3D>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Found report form                                                   */
/* ------------------------------------------------------------------ */

function ReportForm({
  t,
  token,
  accent,
  onDone,
  onCancel,
}: {
  t: Copy
  token: string
  accent: string
  onDone: () => void
  onCancel: () => void
}) {
  const [message, setMessage] = useState('')
  const [placeFound, setPlaceFound] = useState('')
  const [foundAt, setFoundAt] = useState(localDateTimeValue())
  const [reporterContact, setReporterContact] = useState('')
  const [photo, setPhoto] = useState<string | null>(null)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  async function pickPhoto(file: File | undefined) {
    if (!file) return
    setPhotoBusy(true)
    setFormError(null)
    try {
      const compressed = await compressPhoto(file)
      setPhoto(compressed)
    } catch {
      setFormError('Could not process that photo. Try another one.')
    } finally {
      setPhotoBusy(false)
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    setSubmitting(true)
    try {
      const iso = foundAt ? new Date(foundAt) : null
      await apiPost('/api/public/found-report', {
        token,
        message: message.trim() || undefined,
        placeFound: placeFound.trim() || undefined,
        foundAt: iso && !Number.isNaN(iso.getTime()) ? iso.toISOString() : undefined,
        reporterContact: reporterContact.trim() || undefined,
        photo: photo ?? undefined,
      })
      onDone()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Sending failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 pt-3" noValidate>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          aria-label={t.back}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink-soft"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
        </button>
        <h2 className="font-display text-lg font-semibold text-ink">{t.reportFound}</h2>
      </div>

      <div>
        <label htmlFor="fr-message" className="mb-1.5 block text-sm font-medium text-ink">
          {t.whatHappened}
        </label>
        <textarea
          id="fr-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={4}
          maxLength={1000}
          className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink-soft/70 focus:outline-none focus:ring-2 focus:ring-brand/50"
          placeholder="Describe the item and its condition"
        />
      </div>

      <div>
        <label htmlFor="fr-place" className="mb-1.5 block text-sm font-medium text-ink">
          {t.placeFound}
        </label>
        <input
          id="fr-place"
          value={placeFound}
          onChange={(e) => setPlaceFound(e.target.value)}
          maxLength={200}
          className="h-12 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink placeholder:text-ink-soft/70 focus:outline-none focus:ring-2 focus:ring-brand/50"
          placeholder="e.g. Cafe table, Indiranagar"
        />
      </div>

      <div>
        <label htmlFor="fr-time" className="mb-1.5 block text-sm font-medium text-ink">
          {t.foundAt}
        </label>
        <input
          id="fr-time"
          type="datetime-local"
          value={foundAt}
          onChange={(e) => setFoundAt(e.target.value)}
          className="h-12 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink focus:outline-none focus:ring-2 focus:ring-brand/50"
        />
      </div>

      <div>
        <label htmlFor="fr-contact" className="mb-1.5 block text-sm font-medium text-ink">
          {t.yourContact}
        </label>
        <input
          id="fr-contact"
          value={reporterContact}
          onChange={(e) => setReporterContact(e.target.value)}
          maxLength={120}
          inputMode="text"
          autoComplete="off"
          className="h-12 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink placeholder:text-ink-soft/70 focus:outline-none focus:ring-2 focus:ring-brand/50"
          placeholder="Phone or email (shared only with the owner)"
        />
      </div>

      <div>
        <span className="mb-1.5 block text-sm font-medium text-ink">{t.addPhoto}</span>
        {photo ? (
          <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-2.5">
            <img src={photo} alt="Attached item photo" className="h-14 w-14 rounded-lg object-cover" />
            <button
              type="button"
              onClick={() => setPhoto(null)}
              className="ml-auto rounded-full p-2 text-ink-soft hover:bg-muted hover:text-ink"
              aria-label="Remove photo"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={photoBusy}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-white text-sm font-medium text-ink-soft"
          >
            {photoBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ImageIcon className="h-4 w-4" aria-hidden />}
            {photoBusy ? 'Processing...' : 'Choose a photo'}
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => pickPhoto(e.target.files?.[0])}
        />
      </div>

      {formError ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {formError}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={submitting || photoBusy}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-semibold text-white transition-opacity active:opacity-90 disabled:opacity-60"
        style={{ backgroundColor: accent }}
      >
        {submitting ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Send className="h-5 w-5" aria-hidden />}
        {submitting ? 'Sending...' : t.sendReport}
      </button>
    </form>
  )
}

/* ------------------------------------------------------------------ */
/* Secure message form                                                 */
/* ------------------------------------------------------------------ */

function MessageForm({
  t,
  token,
  accent,
  onDone,
  onCancel,
}: {
  t: Copy
  token: string
  accent: string
  onDone: () => void
  onCancel: () => void
}) {
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!message.trim()) {
      setFormError('Write a short message first.')
      return
    }
    setFormError(null)
    setSubmitting(true)
    try {
      await apiPost('/api/public/message', { token, message: message.trim() })
      onDone()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Sending failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 pt-3" noValidate>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          aria-label={t.back}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink-soft"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
        </button>
        <h2 className="font-display text-lg font-semibold text-ink">{t.messageOwner}</h2>
      </div>
      <p className="text-sm leading-relaxed text-ink-soft">
        The owner never sees your number unless you choose to share it. Messages are relayed securely.
      </p>
      <div>
        <label htmlFor="sm-message" className="mb-1.5 block text-sm font-medium text-ink">
          {t.message}
        </label>
        <textarea
          id="sm-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={5}
          maxLength={1000}
          className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink-soft/70 focus:outline-none focus:ring-2 focus:ring-brand/50"
          placeholder="Keep it simple - say what you found and how to reach you"
        />
      </div>
      {formError ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {formError}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={submitting}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-semibold text-white transition-opacity active:opacity-90 disabled:opacity-60"
        style={{ backgroundColor: accent }}
      >
        {submitting ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Send className="h-5 w-5" aria-hidden />}
        {submitting ? 'Sending...' : t.sendMessage}
      </button>
    </form>
  )
}

/* ------------------------------------------------------------------ */
/* Emergency view - calm, large type, approved contacts only           */
/* ------------------------------------------------------------------ */

function EmergencyBody({
  t,
  lang,
  onLangChange,
  profile,
  emergency,
}: {
  t: Copy
  lang: Lang
  onLangChange: (l: Lang) => void
  profile: PublicProfile
  emergency: NonNullable<ScanResponse['emergency']>
}) {
  const accent = safeAccent(profile.accent)
  const contacts = useMemo(() => emergency.contacts ?? [], [emergency.contacts])

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 pb-4">
      <div className="flex justify-end pb-1">
        <LanguageToggle lang={lang} onChange={onLangChange} />
      </div>

      <Reveal3D>
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-red-700">
              {t.emergency}
            </span>
            <PurposeChip purposeLabel={profile.purposeLabel} accent={accent} />
          </div>

          <h1 className="break-words font-display text-4xl font-semibold leading-tight tracking-tight text-ink">
            {emergency.personName || (typeof profile.fields.publicName === 'string' ? profile.fields.publicName : '')}
          </h1>

          {emergency.medicalAlert ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-[16px] text-amber-900"
            >
              <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-warn" aria-hidden />
              <span className="break-words leading-relaxed">{emergency.medicalAlert}</span>
            </div>
          ) : null}

          {emergency.instructions ? (
            <section className="rounded-2xl border border-line bg-white p-4" aria-label={t.ownerInstructions}>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{t.ownerInstructions}</p>
              <p className="mt-2 whitespace-pre-wrap break-words text-[17px] leading-relaxed text-ink">
                {emergency.instructions}
              </p>
            </section>
          ) : null}

          {/* Approved detail sections - blood group, conditions the owner chose to share, etc. */}
          <SectionedFields customFields={profile.customFields} accent={accent} />

          {contacts.length > 0 ? (
            <section aria-label="Guardian contacts" className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
                {lang === 'hi' ? 'गार्जियन संपर्क' : 'Guardian contacts'}
              </p>
              {contacts.map((c, i) => (
                <ContactCard key={`${c.name}-${i}`} contact={c} t={t} accent={accent} />
              ))}
            </section>
          ) : null}

          <p className="pb-2 text-center text-[12px] leading-relaxed text-ink-soft">{t.privacyNote}</p>
        </div>
      </Reveal3D>
    </main>
  )
}

function ContactCard({ contact, t, accent }: { contact: EmergencyContact; t: Copy; accent: string }) {
  const availability = availabilityLabel(contact.availability)
  const phone = contact.maskedPhone
  const dialable = !!phone && !phone.includes('*')

  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-[17px] font-semibold text-ink">
            <span className="break-words">{contact.name}</span>
            {contact.verified ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                <ShieldCheck className="h-3 w-3" aria-hidden /> {t.verifiedContact}
              </span>
            ) : null}
          </p>
          <p className="mt-0.5 text-sm text-ink-soft">{contact.relation.replaceAll('_', ' ').toLowerCase()}</p>
        </div>
        <span className={cn('shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium', availability.tone)}>
          {availability.label}
        </span>
      </div>

      {dialable ? (
        <a
          href={`tel:${phone.replaceAll(' ', '')}`}
          className="mt-3.5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-semibold text-white"
          style={{ backgroundColor: accent }}
          aria-label={`${t.call} ${contact.name}`}
        >
          <Phone className="h-5 w-5" aria-hidden /> {t.call} {contact.name.split(' ')[0]}
        </a>
      ) : phone ? (
        <div className="mt-3.5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-line bg-secondary text-sm font-medium text-ink-soft">
          <PhoneOff className="h-4 w-4" aria-hidden /> {t.revealApproval}
        </div>
      ) : (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-soft">
          <Lock className="h-3.5 w-3.5" aria-hidden /> {t.privacyNote}
        </p>
      )}
    </div>
  )
}
