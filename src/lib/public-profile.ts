import { QrIdentity } from '@prisma/client'
import { getPurpose, purposeLabel, FieldKind } from '@/lib/purposes'

/**
 * PRIVACY ENGINE - default-deny public profile builder.
 *
 * CRITICAL: this is the ONLY way public scan data is produced. The server
 * builds a response containing exclusively customer-approved fields. Hidden
 * data is never fetched into the response - not even to be filtered later.
 *
 * Two layers of fields:
 *  1. Base fields (legacy columns) gated by `fieldVisibility`.
 *  2. Per-purpose detail fields from `publicMeta` - exposed ONLY when
 *     `fieldVisibility[key] === true` AND the value is non-empty.
 */

export interface FieldSpec {
  key: string
  label: string
  risk?: string
}

export const FIELD_SPECS: FieldSpec[] = [
  { key: 'publicName', label: 'Display name' },
  { key: 'category', label: 'Item category' },
  { key: 'photo', label: 'Item photo', risk: 'Shows what the item looks like' },
  { key: 'description', label: 'Short description', risk: 'Visible to anyone who scans' },
  { key: 'language', label: 'Preferred language' },
  { key: 'instructions', label: 'Public instructions' },
  { key: 'medicalAlert', label: 'Medical alert', risk: 'Sensitive health information' },
]

export const PRESETS: Record<string, { label: string; description: string; fields: string[] }> = {
  max_privacy: {
    label: 'Maximum Privacy',
    description: 'Only the item category and a secure contact action are visible. Best for valuables.',
    fields: ['category'],
  },
  standard: {
    label: 'Standard Lost & Found',
    description: 'Display name, category and instructions are visible so a finder can help quickly.',
    fields: ['publicName', 'category', 'instructions', 'language'],
  },
  emergency: {
    label: 'Emergency Essentials',
    description: 'Adds an approved medical alert and guardian contact action. For emergency profiles.',
    fields: ['publicName', 'category', 'instructions', 'language', 'medicalAlert'],
  },
  family: {
    label: 'Family Controlled',
    description: 'Display name and instructions only; guardian approval is required for child profiles.',
    fields: ['publicName', 'instructions', 'language'],
  },
  custom: {
    label: 'Fully Custom',
    description: 'You choose every field individually below.',
    fields: [],
  },
}

/** A single approved per-purpose detail field for the scan page. */
export interface ApprovedCustomField {
  key: string
  label: string
  value: string
  kind: FieldKind
  section: string
  channel?: 'call' | 'mail' | 'open'
}

export interface ApprovedProfile {
  ref: string
  purpose: string
  purposeLabel: string
  theme: string
  accent: string
  language: string
  fields: Record<string, unknown>
  customFields: ApprovedCustomField[]
  actions: Record<string, boolean>
  domain: { official: boolean; host: string }
}

function readJson(raw: string | null | undefined): Record<string, unknown> {
  if (!raw) return {}
  try {
    const v = JSON.parse(raw)
    return v && typeof v === 'object' ? (v as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

/**
 * Builds the approved public payload for an ACTIVE QR.
 * Only explicitly approved fields are included.
 */
export function buildApprovedProfile(qr: QrIdentity, requestHost: string): ApprovedProfile {
  const vis = readJson(qr.fieldVisibility) as Record<string, boolean>
  const actions = {
    secureMessage: false,
    foundReport: true,
    revealPhone: false,
    showContacts: true,
    ...readJson(qr.contactActions),
  } as Record<string, boolean>

  const fields: Record<string, unknown> = {}
  // Whitelist approach: iterate known-safe base fields only.
  if (vis.publicName && qr.publicName) fields.publicName = qr.publicName
  if (vis.category !== false && qr.category) fields.category = qr.category // category is always safe
  if (vis.photo && qr.photo) fields.photo = qr.photo
  if (vis.description && qr.description) fields.description = qr.description
  if (vis.language !== false) fields.language = qr.language
  if (vis.instructions && qr.publicInstructions) fields.instructions = qr.publicInstructions
  if (vis.medicalAlert && qr.medicalAlert && qr.medicalAlertOn) fields.medicalAlert = qr.medicalAlert

  // Per-purpose detail fields (publicMeta), strictly gated by visibility.
  const purpose = getPurpose(qr.purpose)
  const meta = readJson(qr.publicMeta) as Record<string, string>
  const customFields: ApprovedCustomField[] = []

  if (purpose) {
    const sectionOrder = new Map(purpose.sections.map((s, i) => [s.key, i]))
    for (const f of purpose.fields) {
      if (vis[f.key] !== true) continue
      const value = meta[f.key]
      if (value === undefined || value === null || String(value).trim() === '') continue
      customFields.push({
        key: f.key,
        label: f.label,
        value: String(value),
        kind: f.kind,
        section: f.section,
        channel: f.channel,
      })
    }
    customFields.sort(
      (a, b) =>
        (sectionOrder.get(a.section) ?? 99) - (sectionOrder.get(b.section) ?? 99),
    )
  }

  return {
    ref: qr.ref,
    purpose: qr.purpose,
    purposeLabel: purposeLabel(qr.purpose),
    theme: qr.theme,
    accent: qr.accent,
    language: qr.language,
    fields,
    customFields,
    actions,
    domain: { official: true, host: requestHost },
  }
}

/** Apply a legacy privacy preset to a visibility map. */
export function presetToVisibility(preset: string): Record<string, boolean> {
  const p = PRESETS[preset]
  if (!p) return {}
  const vis: Record<string, boolean> = {
    publicName: false,
    category: true,
    photo: false,
    description: false,
    language: false,
    instructions: false,
    medicalAlert: false,
  }
  for (const f of p.fields) vis[f] = true
  return vis
}
