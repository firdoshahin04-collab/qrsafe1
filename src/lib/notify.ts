import { db } from '@/lib/db'

type Channel = 'IN_APP' | 'EMAIL' | 'SMS' | 'WHATSAPP'

interface NotifyInput {
  userId: string
  type: string
  title: string
  body: string
  link?: string | null
}

/**
 * Event-driven notification. Always records an in-app notification.
 * Email/SMS/WhatsApp providers are not configured in this environment:
 * deliveries are recorded as SKIPPED with reason PROVIDER_NOT_CONFIGURED
 * (see SECURITY.md). Never include private profile content in titles/bodies.
 */
export async function notify(input: NotifyInput) {
  const user = await db.user.findUnique({ where: { id: input.userId }, select: { preferences: true, status: true } })
  if (!user || user.status !== 'ACTIVE') return
  let prefs: Record<string, boolean> = {}
  try {
    prefs = JSON.parse(user.preferences || '{}')
  } catch {
    /* default prefs */
  }
  // per-type opt-out support: prefs[type] === false disables
  if (prefs[input.type] === false) return

  await db.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      link: input.link ?? null,
    },
  })

  // Provider queue placeholder - honest about unconfigured channels.
  const channels: Channel[] = ['EMAIL', 'SMS', 'WHATSAPP']
  for (const ch of channels) {
    if (prefs[`channel_${ch}`]) {
      // A real provider would enqueue here; recorded for transparency.
      await db.securityEvent
        .create({
          data: {
            category: 'NOTIFY_SKIPPED',
            severity: 'LOW',
            detail: `${ch} delivery skipped for notification type ${input.type}: PROVIDER_NOT_CONFIGURED`,
            actor: input.userId,
          },
        })
        .catch(() => undefined)
    }
  }
}
