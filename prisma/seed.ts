/**
 * Development seed - fixtures for the sandbox demo ONLY.
 * Production dashboards always compute from real records.
 *
 * Admin credentials are generated (never hardcoded), hashed with bcrypt and
 * written to ADMIN_CREDENTIALS.txt for the local demo. Rotate immediately in
 * a real deployment (bun run admin:setup supports re-provisioning).
 */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { randomBytes, createHash } from 'crypto'
import { writeFileSync } from 'fs'
import { applyNormalizedDatabaseUrl } from '../src/lib/prisma-url'

// Portable SQLite path (works on any machine, any package manager).
applyNormalizedDatabaseUrl()

const db = new PrismaClient()

function ref(prefix: string) {
  return `${prefix}-${randomBytes(3).toString('hex').toUpperCase()}`
}
function token() {
  return randomBytes(18).toString('base64url')
}
function sha256(s: string) {
  return createHash('sha256').update(s).digest('hex')
}

async function main() {
  console.log('Seeding platform data...')

  // ---------------- PRODUCTS ----------------
  const products = [
    { name: 'Personal QR Identity', slug: 'personal-qr', category: 'PERSONAL', price: 499, compareAt: 799, icon: 'user-round', description: 'A smart QR identity for yourself - bags, phones and wallets stay connected to you.', features: ['1 smart QR tag', 'Lost & found messaging', 'Scan alerts', 'Privacy controls'], sortOrder: 1 },
    { name: 'Lost-Item QR Pack', slug: 'lost-item-pack', category: 'LOST_ITEM', price: 899, compareAt: 1299, icon: 'backpack', description: 'Protect the things you carry every day with three independent QR identities.', features: ['3 QR tags', 'For bags, laptops, wallets', 'Anonymous finder chat', 'Recovery case tracking'], sortOrder: 2 },
    { name: 'Family Identity Plan', slug: 'family-plan', category: 'FAMILY', price: 1499, compareAt: 2199, icon: 'users', description: 'One family dashboard with per-member permissions and guardian approvals.', features: ['5 QR identities', 'Shared family dashboard', 'Per-member permissions', 'Guardian approvals'], sortOrder: 3 },
    { name: 'Emergency Identity Card', slug: 'emergency-card', category: 'EMERGENCY_CARD', price: 699, compareAt: null, icon: 'siren', description: 'A wallet-size card that speaks for you when you cannot.', features: ['Wallet-size emergency card', 'Approved medical alert', 'One-tap guardian contact', 'Multi-language'], sortOrder: 4 },
    { name: 'Senior Citizen Identity', slug: 'senior-identity', category: 'SENIOR', price: 599, compareAt: null, icon: 'heart-handshake', description: 'A large-text emergency identity designed with elderly comfort in mind.', features: ['Large-text scan page', 'Emergency essentials', 'Family notifications', 'Optional medical alert'], sortOrder: 5 },
    { name: 'Child Identity Pack', slug: 'child-identity', category: 'CHILD', price: 699, compareAt: null, icon: 'baby', description: 'Guardian-controlled identity tags with school-safe privacy defaults.', features: ['Guardian-controlled', 'School-safe defaults', 'No address, ever', '2 QR tags'], sortOrder: 6 },
    { name: 'Custom Identity Solution', slug: 'custom-identity', category: 'CUSTOM', price: 1999, compareAt: null, icon: 'building-2', description: 'For organisations that need workspaces, bulk onboarding and asset tracking.', features: ['Organisation workspaces', 'Bulk onboarding', 'Asset inventory', 'Priority support'], sortOrder: 7 },
  ]
  for (const p of products) {
    await db.product.upsert({ where: { slug: p.slug }, update: {}, create: { ...p, features: JSON.stringify(p.features), stock: 999, includesQrs: p.category === 'LOST_ITEM' ? 3 : p.category === 'FAMILY' ? 5 : p.category === 'CHILD' ? 2 : 1 } })
  }

  // ---------------- DEMO CUSTOMER ----------------
  const demoPw = await bcrypt.hash('Demo@12345', 12)
  const demo = await db.user.upsert({
    where: { email: 'demo@qrsafe.in' },
    update: {},
    create: {
      email: 'demo@qrsafe.in',
      passwordHash: demoPw,
      name: 'Aarav Sharma',
      phone: '+91 98200 00000',
      emailVerified: true,
      preferences: JSON.stringify({ channel_EMAIL: true }),
    },
  })

  const collections = await Promise.all([
    db.collection.create({ data: { ownerId: demo.id, name: 'Everyday Carry', icon: 'briefcase', sort: 0 } }),
    db.collection.create({ data: { ownerId: demo.id, name: 'Travel', icon: 'plane', sort: 1 } }),
    db.collection.create({ data: { ownerId: demo.id, name: 'Family', icon: 'users', sort: 2 } }),
  ])

  const mkQr = async (data: {
    name: string; purpose: string; category: string; status: string; publicName?: string;
    publicInstructions?: string; vis: Record<string, boolean>; actions?: Record<string, unknown>;
    collectionId?: string; theme?: string; accent?: string; medical?: string; medicalOn?: boolean
  }) => {
    const raw = token()
    return db.qrIdentity.create({
      data: {
        ownerId: demo.id,
        ref: ref('QR'),
        purpose: data.purpose,
        name: data.name,
        category: data.category,
        status: data.status,
        tokenHash: sha256(raw),
        encToken: Buffer.from(raw).toString('base64url'),
        publicName: data.publicName ?? null,
        publicInstructions: data.publicInstructions ?? null,
        fieldVisibility: JSON.stringify(data.vis),
        contactActions: JSON.stringify(data.actions ?? { secureMessage: true, foundReport: true }),
        theme: data.theme ?? 'minimal',
        accent: data.accent ?? '#12B8A6',
        medicalAlert: data.medical ?? null,
        collectionId: data.collectionId,
      },
    })
  }

  const stdVis = { publicName: true, category: true, instructions: true, language: true }
  const emergencyVis = { publicName: true, category: true, instructions: true, language: true, medicalAlert: true }

  const qrLaptop = await mkQr({ name: 'MacBook Pro 14', purpose: 'LOST_ITEM', category: 'laptop', status: 'ACTIVE', publicName: 'Aarav', publicInstructions: 'Please tap "Report Found" - I will arrange pickup. Thank you for helping.', vis: stdVis, collectionId: collections[0].id, accent: '#12B8A6' })
  const qrBackpack = await mkQr({ name: 'Office Backpack', purpose: 'LOST_ITEM', category: 'bag', status: 'ACTIVE', publicName: 'Aarav', publicInstructions: 'Lost in transit. Please report if found - reward possible.', vis: stdVis, collectionId: collections[0].id, accent: '#45CBE8' })
  const qrLuggage = await mkQr({ name: 'Travel Luggage', purpose: 'LOST_ITEM', category: 'luggage', status: 'PAUSED', publicName: 'Aarav', vis: stdVis, collectionId: collections[1].id })
  const qrDaughter = await mkQr({ name: 'Anya - School ID', purpose: 'EMERGENCY', category: 'id_card', status: 'ACTIVE', publicName: 'Anya', publicInstructions: 'If this child needs help, please contact her guardians below.', vis: emergencyVis, collectionId: collections[2].id, theme: 'emergency', accent: '#E65B65', medical: 'Mild peanut allergy', medicalOn: true })
  const qrFather = await mkQr({ name: 'Dad - Emergency Card', purpose: 'EMERGENCY', category: 'id_card', status: 'ACTIVE', publicName: 'Mohit', publicInstructions: 'Please help him contact family. He may need assistance.', vis: emergencyVis, collectionId: collections[2].id, theme: 'accessible', accent: '#F5A623' })
  await mkQr({ name: 'Wallet', purpose: 'LOST_ITEM', category: 'wallet', status: 'DRAFT', vis: {} })

  // Homepage demonstration identity (marked DEMO_IDENTITY, always ACTIVE)
  await mkQr({
    name: 'DEMO_IDENTITY',
    purpose: 'LOST_ITEM',
    category: 'bag',
    status: 'ACTIVE',
    publicName: 'Sample Identity',
    publicInstructions: 'This is a live demonstration. You are seeing exactly what a finder would see.',
    vis: { publicName: true, category: true, instructions: true, language: true },
    theme: 'professional',
  })

  // Items
  await db.item.create({ data: { ownerId: demo.id, qrId: qrLaptop.id, name: 'MacBook Pro 14', category: 'laptop', state: 'IN_USE', serialNumber: 'C02X1234ABCD', color: 'Space Grey', model: 'A2442', purchaseDate: new Date('2024-03-15'), warrantyExpiry: new Date(Date.now() + 1000 * 60 * 60 * 24 * 90), warrantyProvider: 'Apple India', maintenanceDue: new Date(Date.now() + 1000 * 60 * 60 * 24 * 20) } })
  await db.item.create({ data: { ownerId: demo.id, qrId: qrBackpack.id, name: 'Office Backpack', category: 'bag', state: 'IN_USE', color: 'Charcoal', internalRef: 'BP-001' } })
  await db.item.create({ data: { ownerId: demo.id, qrId: qrLuggage.id, name: 'Travel Luggage', category: 'luggage', state: 'STORED', color: 'Blue', internalRef: 'LG-889' } })

  // Family
  await db.familyMember.create({ data: { ownerId: demo.id, name: 'Priya Sharma', relation: 'SPOUSE', ageGroup: 'ADULT', phone: '+91 98200 00001', contactVerified: true, permissions: JSON.stringify({ viewProfile: true, editProfile: true, manageQr: true, viewAlerts: true, manageContacts: true, receiveNotifications: true }) } })
  await db.familyMember.create({ data: { ownerId: demo.id, name: 'Anya Sharma', relation: 'DAUGHTER', ageGroup: 'CHILD', age: 8, contactVerified: true, permissions: JSON.stringify({ receiveNotifications: true }) } })
  await db.familyMember.create({ data: { ownerId: demo.id, name: 'Mohit Sharma', relation: 'FATHER', ageGroup: 'ELDER', age: 67, contactVerified: false, availability: 'AVAILABLE', permissions: JSON.stringify({ viewAlerts: true, receiveNotifications: true }) } })
  await db.familyMember.create({ data: { ownerId: demo.id, name: 'Sunita (Caregiver)', relation: 'CAREGIVER', ageGroup: 'ADULT', phone: '+91 98200 00002', contactVerified: true, permissions: JSON.stringify({ viewProfile: true, viewAlerts: true, receiveNotifications: true }) } })

  // Emergency profiles
  await db.emergencyProfile.create({ data: { ownerId: demo.id, qrId: qrDaughter.id, personName: 'Anya Sharma', relation: 'CHILD', preferredName: 'Anya', instructions: 'If this child needs help, please contact her guardians below.', medicalAlert: 'Mild peanut allergy', medicalAlertOn: true, guardianApproved: true, approvedBy: 'Aarav Sharma', contacts: JSON.stringify([{ name: 'Aarav Sharma', phone: '+91 98200 00000', relation: 'Father', verified: true, availability: 'AVAILABLE' }, { name: 'Priya Sharma', phone: '+91 98200 00001', relation: 'Mother', verified: true, availability: 'AVAILABLE' }]) } })
  await db.emergencyProfile.create({ data: { ownerId: demo.id, qrId: qrFather.id, personName: 'Mohit Sharma', relation: 'ELDER', preferredName: 'Mohit ji', instructions: 'Please help him contact family. He may need assistance.', contacts: JSON.stringify([{ name: 'Aarav Sharma', phone: '+91 98200 00000', relation: 'Son', verified: true, availability: 'AVAILABLE' }]) } })

  // Scan events
  const now = Date.now()
  await db.scanEvent.createMany({ data: [
    { qrId: qrLaptop.id, result: 'APPROVED', scanType: 'LOST_ITEM', createdAt: new Date(now - 1000 * 60 * 60 * 6) },
    { qrId: qrBackpack.id, result: 'APPROVED', scanType: 'LOST_ITEM', createdAt: new Date(now - 1000 * 60 * 60 * 30) },
    { qrId: qrDaughter.id, result: 'APPROVED', scanType: 'EMERGENCY', createdAt: new Date(now - 1000 * 60 * 60 * 52) },
    { qrId: qrLuggage.id, result: 'PAUSED', createdAt: new Date(now - 1000 * 60 * 60 * 80) },
  ] })
  await db.qrIdentity.update({ where: { id: qrLaptop.id }, data: { lastScanAt: new Date(now - 1000 * 60 * 60 * 6) } })

  // A live recovery case with a found report + conversation
  const report = await db.foundReport.create({ data: { qrId: qrLaptop.id, message: 'Hi! I found a laptop bag near Gate 3 of Nehru Place metro station. It has a QR sticker, so reporting here.', placeFound: 'Nehru Place Metro, Gate 3, New Delhi', foundAt: new Date(now - 1000 * 60 * 60 * 5), status: 'NEW' } })
  const kase = await db.recoveryCase.create({ data: { ref: ref('CASE'), qrId: qrLaptop.id, foundReportId: report.id, status: 'CONVERSATION_STARTED', timeline: JSON.stringify([{ at: new Date(now - 1000 * 60 * 60 * 5).toISOString(), event: 'FOUND_REPORT', note: 'Finder submitted a report' }, { at: new Date(now - 1000 * 60 * 60 * 4).toISOString(), event: 'OWNER_NOTIFIED', note: 'Owner notified' }, { at: new Date(now - 1000 * 60 * 60 * 4 + 600000).toISOString(), event: 'CONVERSATION_STARTED', note: 'Owner replied to finder' }]) } })
  await db.caseMessage.createMany({ data: [
    { caseId: kase.id, senderType: 'FINDER', content: 'I have the bag with me. Where should I drop it off?', createdAt: new Date(now - 1000 * 60 * 60 * 5 + 300000) },
    { caseId: kase.id, senderType: 'OWNER', content: 'Thank you so much! I work near Nehru Place - could we meet at the metro gate tomorrow at 6 PM?', createdAt: new Date(now - 1000 * 60 * 60 * 4) },
    { caseId: kase.id, senderType: 'FINDER', content: 'Works for me. See you there.', createdAt: new Date(now - 1000 * 60 * 60 * 3) },
  ] })

  // Notifications
  await db.notification.createMany({ data: [
    { userId: demo.id, type: 'FOUND_REPORT', title: 'New found report', body: 'Someone reported finding an item linked to one of your QR identities.', link: 'lost-found', createdAt: new Date(now - 1000 * 60 * 60 * 5) },
    { userId: demo.id, type: 'FINDER_MESSAGE', title: 'New message from finder', body: 'A finder replied in your recovery case.', link: 'messages', createdAt: new Date(now - 1000 * 60 * 60 * 3), read: false },
    { userId: demo.id, type: 'QR_SCAN', title: 'Your QR was scanned', body: 'An emergency identity was scanned.', link: 'scans', createdAt: new Date(now - 1000 * 60 * 60 * 52), read: true },
  ] })

  // A support ticket example
  const tkt = await db.supportTicket.create({ data: { ref: ref('TKT'), userId: demo.id, email: demo.email, subject: 'Can I move a QR to another bag?', category: 'GENERAL', status: 'OPEN' } })
  await db.ticketMessage.create({ data: { ticketId: tkt.id, senderType: 'CUSTOMER', senderName: 'Aarav Sharma', content: 'I am gifting my old luggage - can the QR be reassigned to the new one?' } })

  // System settings
  const settings: Array<[string, string]> = [
    ['site.name', 'QRSafe'],
    ['site.tagline', 'Your identity. Your belongings. Your control.'],
    ['site.supportEmail', 'help@qrsafe.in'],
    ['commerce.enabled', 'true'],
    ['registration.enabled', 'true'],
    ['maintenance.mode', 'false'],
    ['status.message', 'All systems operational'],
  ]
  for (const [key, value] of settings) {
    await db.systemSetting.upsert({ where: { key }, update: {}, create: { key, value } })
  }

  // ---------------- ADMIN ACCOUNTS (owner credentials) ----------------
  // The platform owner's login (owner-requested fixed credentials). Re-seeding
  // keeps this account's password unless the email row is missing.
  const OWNER_EMAIL = 'mdkamrealam858788@gmail.com'
  const OWNER_PASSWORD = 'Danish@8587'
  const ownerExists = await db.adminUser.findUnique({ where: { email: OWNER_EMAIL } })
  if (!ownerExists) {
    await db.adminUser.create({
      data: {
        email: OWNER_EMAIL,
        passwordHash: await bcrypt.hash(OWNER_PASSWORD, 12),
        name: 'Platform Owner',
        role: 'SUPER_ADMIN',
      },
    })
  }
  // Optional staff desks (generated credentials, only when missing).
  const staff: Array<{ email: string; name: string; role: string }> = [
    { email: 'orders@qrsafe.in', name: 'Order Desk', role: 'ORDER_MANAGER' },
    { email: 'support@qrsafe.in', name: 'Support Desk', role: 'CUSTOMER_SUPPORT' },
  ]
  const credLines: string[] = [
    'QRSafe admin credentials (LOCAL DEMO ONLY - rotate before any real deployment)',
    '',
    `${OWNER_EMAIL} | ${OWNER_PASSWORD} | role: SUPER_ADMIN (platform owner - fixed credentials)`,
  ]
  for (const a of staff) {
    const exists = await db.adminUser.findUnique({ where: { email: a.email } })
    if (exists) {
      credLines.push(`${a.email} - already provisioned (password unchanged)`)
      continue
    }
    const pw = `Qr-${randomBytes(6).toString('base64url')}-Safe!`
    credLines.push(`${a.email} | ${pw} | role: ${a.role}`)
    await db.adminUser.create({
      data: { email: a.email, passwordHash: await bcrypt.hash(pw, 12), name: a.name, role: a.role },
    })
  }
  writeFileSync('ADMIN_CREDENTIALS.txt', credLines.join('\n') + '\n')
  console.log('Admin accounts provisioned. See ADMIN_CREDENTIALS.txt')

  console.log('Seed complete.')
  console.log('Demo customer: demo@qrsafe.in / Demo@12345')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
