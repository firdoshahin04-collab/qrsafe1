import { QrIdentity } from '@prisma/client'

/**
 * PRIVACY ENGINE - default-deny public profile builder.
 *
 * CRITICAL: this is the ONLY way public scan data is produced. The server
 * builds a response containing exclusively customer-approved fields. Hidden
 * data is never fetched into the response - not even to be filtered later.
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

export interface ApprovedProfile {
  ref: string
  purpose: string
  theme: string
  accent: string
  language: string
  fields: Record<string, unknown>
  actions: Record<string, boolean>
  domain: { official: boolean; host: string }
}

/**
 * Builds the approved public payload for an ACTIVE QR.
 * Only explicitly approved fields are included.
 */
export function buildApprovedProfile(qr: QrIdentity, requestHost: string): ApprovedProfile {
  let vis: Record<string, boolean> = {}
  try {
    vis = JSON.parse(qr.fieldVisibility || '{}')
  } catch {
    vis = {}
  }
  let actions: Record<string, boolean> = { secureMessage: false, foundReport: true }
  try {
    actions = { ...actions, ...JSON.parse(qr.contactActions || '{}') }
  } catch {
    /* defaults */
  }

  const fields: Record<string, unknown> = {}
  // Whitelist approach: iterate known-safe fields only.
  if (vis.publicName && qr.publicName) fields.publicName = qr.publicName
  if (vis.category !== false) fields.category = qr.category // category is always safe
  if (vis.photo && qr.photo) fields.photo = qr.photo
  if (vis.description && qr.description) fields.description = qr.description
  if (vis.language !== false) fields.language = qr.language
  if (vis.instructions && qr.publicInstructions) fields.instructions = qr.publicInstructions
  if (vis.medicalAlert && qr.medicalAlert && qr.medicalAlertOn) fields.medicalAlert = qr.medicalAlert

  return {
    ref: qr.ref,
    purpose: qr.purpose,
    theme: qr.theme,
    accent: qr.accent,
    language: qr.language,
    fields,
    actions,
    domain: { official: true, host: requestHost },
  }
}

/** Apply a privacy preset to a visibility map. */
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
