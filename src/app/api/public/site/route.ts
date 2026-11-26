import { db } from '@/lib/db'
import { ok } from '@/lib/api'

const SETTING_KEYS = [
  'site.name',
  'site.tagline',
  'site.supportEmail',
  'site.announcement',
  'site.announcement.enabled',
  'commerce.enabled',
]

const DEFAULT_TAGLINE = 'One QR. Everything connected. Nothing over-shared.'
const DEFAULT_SUPPORT_EMAIL = 'help@qrsafe.in'

/** Public site metadata - fast, unauthenticated, admin-configurable only. */
export async function GET() {
  const settings = await db.systemSetting.findMany({ where: { key: { in: SETTING_KEYS } } })
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]))

  const announcement = map['site.announcement'] ?? ''

  return ok({
    site: {
      name: map['site.name'] || 'QRSafe',
      tagline: map['site.tagline'] || DEFAULT_TAGLINE,
      supportEmail: map['site.supportEmail'] || DEFAULT_SUPPORT_EMAIL,
      announcement,
      announcementEnabled: map['site.announcement.enabled'] !== 'false' && announcement.trim().length > 0,
      commerceEnabled: map['commerce.enabled'] !== 'false',
    },
  })
}
