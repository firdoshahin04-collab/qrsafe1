/**
 * Seeds (or repairs) the DEMO_IDENTITY QR used by the public homepage demo:
 *  - /api/public/demo-qr returns a REAL scannable QR that opens /?scan=<token>
 *  - the "Try the live demo" section on the marketing page opens the scan
 *    experience for this identity.
 *
 * Run: bun scripts/seed-demo-identity.ts
 */
import { PrismaClient } from '@prisma/client'
import crypto from 'node:crypto'
import { applyNormalizedDatabaseUrl } from '../src/lib/prisma-url'

// Portable SQLite path (works on any machine, any package manager).
applyNormalizedDatabaseUrl()

const db = new PrismaClient()

const SECRET = process.env.APP_SECRET || 'qrsafe-dev-secret-do-not-use-in-production'
const KEY = crypto.createHash('sha256').update(SECRET).digest()

function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex')
}

function generateToken(bytes = 18): string {
  return crypto.randomBytes(bytes).toString('base64url')
}

function randomRef(prefix: string): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = crypto.randomBytes(6)
  let out = ''
  for (let i = 0; i < 6; i++) out += alphabet[bytes[i] % alphabet.length]
  return `${prefix}-${out}`
}

/** Mirrors src/lib/crypto.ts encrypt(): AES-256-GCM -> iv.tag.cipher (base64url). */
function encrypt(plain: string): string {
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', KEY, iv)
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return [iv.toString('base64url'), tag.toString('base64url'), enc.toString('base64url')].join('.')
}

const FIELD_VISIBILITY = JSON.stringify({
  publicName: true,
  description: true,
  instructions: true,
  photo: false,
  medicalAlert: false,
  custom: true,
})

const CONTACT_ACTIONS = JSON.stringify({
  secureMessage: true,
  foundReport: true,
  revealPhone: false,
  showContacts: false,
})

async function main() {
  const owner = await db.user.findFirst({ where: { status: 'ACTIVE' }, orderBy: { createdAt: 'asc' } })
  if (!owner) throw new Error('No active user found to own the demo identity')

  const existing = await db.qrIdentity.findFirst({ where: { name: 'DEMO_IDENTITY' } })
  const rawToken = generateToken()
  const shared = {
    status: 'ACTIVE',
    publicName: 'Sample Identity',
    publicDescription: 'This is a live demonstration of a QRSafe identity page - exactly what a finder sees.',
    publicInstructions:
      'This is a live demonstration. You are seeing exactly what a finder would see. No real owner data is attached.',
    publicMeta: JSON.stringify({
      bag_type: 'Smart Bag Tag (demo)',
      color: 'Teal',
      brand: 'QRSafe',
      last_seen: 'Demo profile - public data only',
    }),
    fieldVisibility: FIELD_VISIBILITY,
    contactActions: CONTACT_ACTIONS,
    tokenHash: sha256(rawToken),
    encToken: encrypt(rawToken),
  }

  if (existing) {
    await db.qrIdentity.update({ where: { id: existing.id }, data: shared })
    console.log('DEMO_IDENTITY refreshed:', existing.ref)
  } else {
    const qr = await db.qrIdentity.create({
      data: {
        ownerId: owner.id,
        ref: randomRef('QR'),
        purpose: 'LOST_ITEM',
        name: 'DEMO_IDENTITY',
        category: 'bag',
        theme: 'friendly',
        accent: '#12B8A6',
        language: 'en',
        ...shared,
      },
    })
    await db.qrStatusHistory.create({
      data: { qrId: qr.id, toStatus: 'ACTIVE', actor: 'system', reason: 'Demo identity seeded' },
    })
    console.log('DEMO_IDENTITY created:', qr.ref)
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
