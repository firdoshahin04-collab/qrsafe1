/**
 * Expanded commerce catalog - Amazon/Flipkart-style storefront fixtures.
 * Run: bun run prisma/seed-products.ts
 */
import { PrismaClient } from '@prisma/client'
import { applyNormalizedDatabaseUrl } from '../src/lib/prisma-url'

// Portable SQLite path (works on any machine, any package manager).
applyNormalizedDatabaseUrl()

const db = new PrismaClient()

type Field = {
  key: string
  label: string
  type: 'text' | 'tel' | 'number' | 'select' | 'textarea' | 'date'
  required?: boolean
  placeholder?: string
  help?: string
  options?: string[]
}

const BLOOD = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-', 'Not known']

const f = (
  key: string,
  label: string,
  type: Field['type'],
  required: boolean,
  placeholder?: string,
  help?: string,
  options?: string[],
): Field => ({ key, label, type, required, placeholder, help, options })

const CHILD_SCHEMA: Field[] = [
  f('childName', "Child's full name", 'text', true, 'e.g. Aarav Khan', 'Printed on the band'),
  f('parentPhone', "Parent's mobile number", 'tel', true, '10-digit mobile', 'Anyone who scans can call you'),
  f('altPhone', 'Alternate contact', 'tel', false, 'Grandparent / guardian'),
  f('age', "Child's age", 'number', true, 'e.g. 7'),
  f('bloodGroup', 'Blood group', 'select', false, undefined, 'Shown in emergencies', BLOOD),
  f('allergies', 'Allergies / medical notes', 'textarea', false, 'e.g. Penicillin, peanuts'),
  f('homeAddress', 'Home locality', 'text', false, 'e.g. Indiranagar, Bengaluru'),
]

const SENIOR_SCHEMA: Field[] = [
  f('seniorName', 'Full name', 'text', true, 'e.g. Smt. Kamla Devi'),
  f('age', 'Age', 'number', true, 'e.g. 72'),
  f('bloodGroup', 'Blood group', 'select', false, undefined, undefined, BLOOD),
  f('medications', 'Daily medications', 'textarea', false, 'e.g. Thyronorm 50mcg'),
  f('conditions', 'Medical conditions', 'textarea', false, 'e.g. Diabetes type 2'),
  f('emergencyPhone', 'Emergency contact number', 'tel', true, '10-digit mobile'),
  f('doctorPhone', "Doctor's number", 'tel', false, 'Optional'),
]

const EMERGENCY_SCHEMA: Field[] = [
  f('fullName', 'Full name', 'text', true, 'As printed on the card'),
  f('bloodGroup', 'Blood group', 'select', false, undefined, undefined, BLOOD),
  f('emergencyPhone', 'Emergency contact', 'tel', true, '10-digit mobile'),
  f('conditions', 'Medical conditions', 'textarea', false, 'e.g. Asthma'),
  f('doctorPhone', "Doctor's number", 'tel', false, 'Optional'),
  f('insurance', 'Insurance / policy no.', 'text', false, 'Optional'),
]

const OWNER_SCHEMA: Field[] = [
  f('ownerName', 'Owner name', 'text', true, 'Printed on the tag'),
  f('ownerPhone', 'Mobile number', 'tel', true, '10-digit mobile'),
  f('rewardNote', 'Reward note', 'text', false, 'e.g. Reward ₹200 on safe return'),
]

const PET_SCHEMA: Field[] = [
  f('petName', "Pet's name", 'text', true, 'e.g. Sheru'),
  f('breed', 'Breed', 'text', false, 'e.g. Indie / Labrador'),
  f('ownerPhone', "Owner's mobile", 'tel', true, '10-digit mobile'),
  f('altPhone', 'Alternate contact', 'tel', false, 'Family / neighbour'),
  f('vetPhone', "Vet's number", 'tel', false, 'Optional'),
  f('medicalNotes', 'Medical notes', 'textarea', false, 'e.g. Needs daily medication'),
]

const VEHICLE_SCHEMA: Field[] = [
  f('ownerName', 'Owner name', 'text', true),
  f('ownerPhone', 'Mobile number', 'tel', true, '10-digit mobile'),
  f('vehicleNumber', 'Vehicle number', 'text', true, 'e.g. DL 8C 1234'),
  f('parkingNote', 'Parking / contact note', 'text', false, 'Shown to whoever scans'),
]

const FAMILY_SCHEMA: Field[] = [
  f('familyName', 'Family name', 'text', true, 'e.g. The Sharma Family'),
  f('primaryPhone', 'Primary contact', 'tel', true, '10-digit mobile'),
  f('members', 'Members (comma separated)', 'text', false, 'e.g. Ravi, Sunita, Aarav, Ira'),
  f('homeAddress', 'Home locality', 'text', false, 'e.g. Salt Lake, Kolkata'),
]

const DEVICE_SCHEMA: Field[] = [
  f('ownerName', 'Owner name', 'text', true),
  f('ownerPhone', 'Mobile number', 'tel', true, '10-digit mobile'),
  f('deviceNote', 'Device / bag description', 'text', false, 'e.g. Grey Dell laptop'),
]

type SeedProduct = {
  slug: string
  name: string
  description: string
  category: string
  price: number
  compareAt?: number
  icon: string
  features: string[]
  detailsSchema: Field[]
  stock: number
  includesQrs: number
  image?: string
  badge?: boolean // keep visible
}

const CATALOG: SeedProduct[] = [
  // ---------- Existing plans ----------
  {
    slug: 'personal-qr',
    name: 'Personal QR Identity',
    description:
      'One smart QR identity for everything you carry. Scan reveals only what you choose to show, with live privacy controls in your dashboard.',
    category: 'PERSONAL',
    price: 499,
    compareAt: 799,
    icon: 'user-round',
    features: [
      'One QR, unlimited use cases',
      'Field-by-field privacy controls',
      'Instant scan alerts on your phone',
      'Pause or revoke anytime',
    ],
    detailsSchema: [f('fullName', 'Full name', 'text', true, 'e.g. Priya Verma'), f('phone', 'Mobile number', 'tel', true, '10-digit mobile'), f('city', 'City', 'text', false, 'e.g. Pune')],
    stock: 500,
    includesQrs: 1,
  },
  {
    slug: 'lost-item-pack',
    name: 'Lost-Item QR Pack',
    description:
      'A pack of 3 durable QR tags for the things you lose most - bags, bottles, notebooks. Finders scan, chat with you, never see your number.',
    category: 'LOST_ITEM',
    price: 899,
    compareAt: 1299,
    icon: 'backpack',
    features: [
      '3 weather-proof QR tags',
      'Anonymous finder chat',
      'Reward offer support',
      'Scan location history',
    ],
    detailsSchema: OWNER_SCHEMA,
    stock: 320,
    includesQrs: 3,
  },
  {
    slug: 'family-plan',
    name: 'Family Identity Plan',
    description:
      'Five linked identities under one guardian dashboard. Approve what kids can share, get alerts when anyone in the family is scanned.',
    category: 'FAMILY',
    price: 1499,
    compareAt: 2199,
    icon: 'users',
    features: [
      '5 identities, 1 dashboard',
      'Guardian approvals for minors',
      'Per-member permissions',
      'Family scan timeline',
    ],
    detailsSchema: FAMILY_SCHEMA,
    stock: 240,
    includesQrs: 5,
  },
  {
    slug: 'emergency-card',
    name: 'Emergency Identity Card',
    description:
      'Wallet-sized emergency card. Scan shows blood group, conditions and who to call - only in a life-threatening situation you allow.',
    category: 'EMERGENCY_CARD',
    price: 699,
    icon: 'siren',
    features: [
      'First-responder view',
      'Always-on emergency fields',
      'Medical consent controls',
      'Water-resistant PVC',
    ],
    detailsSchema: EMERGENCY_SCHEMA,
    stock: 400,
    includesQrs: 1,
  },
  {
    slug: 'senior-identity',
    name: 'Senior Citizen Identity',
    description:
      'Large-text, elder-friendly identity page. If a senior is lost, whoever scans sees family contacts instantly - nothing else.',
    category: 'SENIOR',
    price: 599,
    icon: 'heart-handshake',
    features: [
      'Elder-friendly big-text page',
      'One-tap call family',
      'Dementia-safe minimal view',
      'Landline support',
    ],
    detailsSchema: SENIOR_SCHEMA,
    stock: 300,
    includesQrs: 1,
  },
  {
    slug: 'child-identity',
    name: 'Child Identity Pack',
    description:
      'Guardian-controlled identity for your child. School trips, parks, crowds - finder sees only what you approved, you get an alert instantly.',
    category: 'CHILD',
    price: 699,
    icon: 'baby',
    features: [
      'Guardian-approved fields only',
      'Instant parent alert on scan',
      'No phone number exposed',
      'Includes 2 QR stickers',
    ],
    detailsSchema: CHILD_SCHEMA,
    stock: 350,
    includesQrs: 2,
  },
  {
    slug: 'custom-identity',
    name: 'Custom Identity Solution',
    description:
      'For teams, schools, NGOs and events. Bulk QR identities with your own fields, branding and a shared control dashboard.',
    category: 'CUSTOM',
    price: 1999,
    icon: 'building-2',
    features: [
      'Custom fields & branding',
      'Bulk generation',
      'Team dashboard',
      'Priority support',
    ],
    detailsSchema: [
      f('orgName', 'Organisation / event name', 'text', true, 'e.g. Sunshine School'),
      f('contactPhone', 'Coordinator contact', 'tel', true, '10-digit mobile'),
      f('teamSize', 'Approx. members', 'number', true, 'e.g. 120'),
      f('notes', 'Requirements', 'textarea', false, 'Tell us what you need'),
    ],
    stock: 150,
    includesQrs: 1,
  },

  // ---------- New physical products ----------
  {
    slug: 'kids-wrist-band',
    name: 'Kids Safety Wrist Band',
    description:
      'Soft, hypoallergenic silicone band with an engraved QR. If your child is lost, one scan shows your phone number and approved details - you get a scan alert with location the same second.',
    category: 'CHILD',
    price: 449,
    compareAt: 799,
    icon: 'baby',
    image: '/products/kids-wrist-band.png',
    features: [
      'Skin-safe adjustable silicone, ages 2-14',
      'One scan shows parent contact instantly',
      'Live scan alert with location',
      'Waterproof, scratch-proof engraving',
      'Add allergies & blood group for emergencies',
    ],
    detailsSchema: CHILD_SCHEMA,
    stock: 180,
    includesQrs: 1,
  },
  {
    slug: 'qr-keychain',
    name: 'QR Smart Keychain',
    description:
      'Metal keychain with laser-etched QR. Keys, bags, remotes - whatever it is attached to comes home. Finder scans, chats with you, no number exposed.',
    category: 'LOST_ITEM',
    price: 299,
    compareAt: 499,
    icon: 'backpack',
    image: '/products/qr-keychain.png',
    features: [
      'Brushed metal, laser-etched QR',
      'Anonymous finder chat',
      'Optional reward message',
      'Keyring fits bags & remotes',
    ],
    detailsSchema: OWNER_SCHEMA,
    stock: 260,
    includesQrs: 1,
  },
  {
    slug: 'luggage-qr-tag',
    name: 'Luggage QR Tag',
    description:
      'Airport-proof luggage tag with QR and write-on address flap. Airlines and finders can reach you in seconds - without your boarding details ever being public.',
    category: 'LOST_ITEM',
    price: 349,
    compareAt: 549,
    icon: 'backpack',
    image: '/products/luggage-qr-tag.png',
    features: [
      'Heavy-duty strap, survives baggage belts',
      'Scan shows contact only when you allow',
      'Works offline - airlines can call too',
      'Fits suitcases, duffels, backpacks',
    ],
    detailsSchema: [
      f('ownerName', 'Owner name', 'text', true, 'Printed on the flap'),
      f('ownerPhone', 'Mobile number', 'tel', true, '10-digit mobile'),
      f('email', 'Email', 'text', false, 'Optional, shown on scan page'),
      f('homeCity', 'Home city', 'text', false, 'e.g. Mumbai'),
    ],
    stock: 210,
    includesQrs: 1,
  },
  {
    slug: 'pet-qr-tag',
    name: 'Pet QR Collar Tag',
    description:
      'Silent, jingle-free metal tag with QR. Whoever finds your dog or cat scans and reaches you instantly - with vet and medication info if needed.',
    category: 'LOST_ITEM',
    price: 329,
    compareAt: 499,
    icon: 'heart-handshake',
    image: '/products/pet-qr-tag.png',
    features: [
      'Silent lightweight metal tag',
      'Vet & medication info on scan',
      'Alternate contact support',
      'Fits any collar',
    ],
    detailsSchema: PET_SCHEMA,
    stock: 190,
    includesQrs: 1,
  },
  {
    slug: 'bicycle-qr-tag',
    name: 'Bicycle QR Frame Tag',
    description:
      'Reflective frame tag with QR for cycles and e-scooters. Parking guards, security and good samaritans can identify and return your ride fast.',
    category: 'LOST_ITEM',
    price: 279,
    compareAt: 429,
    icon: 'backpack',
    image: '/products/bicycle-qr-tag.png',
    features: [
      'Reflective, night-visible tag',
      'Weather-proof lamination',
      'Scan alert with location',
      'Fits all frame sizes',
    ],
    detailsSchema: [
      f('ownerName', 'Owner name', 'text', true),
      f('ownerPhone', 'Mobile number', 'tel', true, '10-digit mobile'),
      f('bikeModel', 'Bicycle model', 'text', false, 'e.g. Hero Sprint Pro'),
    ],
    stock: 170,
    includesQrs: 1,
  },
  {
    slug: 'emergency-qr-card-wallet',
    name: 'Wallet Emergency QR Card',
    description:
      'Credit-card sized PVC emergency card. Paramedics scan and see blood group, conditions, emergency contact - exactly what you approved, nothing more.',
    category: 'EMERGENCY_CARD',
    price: 249,
    compareAt: 399,
    icon: 'siren',
    image: '/products/emergency-qr-card.png',
    features: [
      'CR80 PVC card, wallet-friendly',
      'First-responder friendly page',
      'Insurance number storage',
      'Emergency contact one-tap call',
    ],
    detailsSchema: EMERGENCY_SCHEMA,
    stock: 280,
    includesQrs: 1,
  },
  {
    slug: 'senior-medical-band',
    name: 'Senior Citizen Medical Band',
    description:
      'Comfortable fabric band with a large QR and big-text scan page. Designed for elders with memory difficulties - one scan connects them to family instantly.',
    category: 'SENIOR',
    price: 449,
    compareAt: 649,
    icon: 'heart-handshake',
    image: '/products/senior-medical-band.png',
    features: [
      'Large-print elder-friendly page',
      'One-tap call to family',
      'Medications & doctor visible',
      'Soft fabric, all-day comfort',
    ],
    detailsSchema: SENIOR_SCHEMA,
    stock: 160,
    includesQrs: 1,
  },
  {
    slug: 'school-bag-qr-patch',
    name: 'School Bag QR Patch',
    description:
      'Bright embroidered patch with QR for school bags and tiffins. Teachers, bus attendants and parents can identify and contact you in a tap.',
    category: 'CHILD',
    price: 249,
    compareAt: 399,
    icon: 'baby',
    image: '/products/school-bag-qr-patch.png',
    features: [
      'Sew-on / iron-on patch',
      'Machine-wash safe',
      'Class & school fields optional',
      'Parent alert on every scan',
    ],
    detailsSchema: [
      f('childName', "Child's name", 'text', true, 'Embroidered on patch'),
      f('schoolName', 'School name', 'text', false, 'Optional'),
      f('className', 'Class / section', 'text', false, 'e.g. 3-B'),
      f('parentPhone', "Parent's mobile", 'tel', true, '10-digit mobile'),
    ],
    stock: 220,
    includesQrs: 1,
  },
  {
    slug: 'family-qr-band-pack',
    name: 'Family QR Band Pack (4)',
    description:
      'Four color-coded wrist bands for the whole family on one dashboard. Each member gets own permissions, you get one timeline of every scan.',
    category: 'FAMILY',
    price: 1099,
    compareAt: 1799,
    icon: 'users',
    image: '/products/family-qr-band-pack.png',
    features: [
      '4 bands, 1 family dashboard',
      'Color-coded per member',
      'Per-member privacy controls',
      'Shared family scan timeline',
    ],
    detailsSchema: FAMILY_SCHEMA,
    stock: 140,
    includesQrs: 4,
  },
  {
    slug: 'vehicle-qr-sticker',
    name: 'Vehicle QR Sticker',
    description:
      'Windshield-safe QR sticker for cars and two-wheelers. Wrong parking? Blocked driveway? Anyone scans and calls you - your number stays private till you allow.',
    category: 'CUSTOM',
    price: 349,
    compareAt: 499,
    icon: 'building-2',
    image: '/products/vehicle-qr-sticker.png',
    features: [
      'UV-protected windshield sticker',
      'One-tap call for parking issues',
      'Number stays private by default',
      'Remove-and-reuse adhesive',
    ],
    detailsSchema: VEHICLE_SCHEMA,
    stock: 200,
    includesQrs: 1,
  },
  {
    slug: 'device-qr-stickers',
    name: 'Device & Notebook QR Stickers',
    description:
      'Sheet of 6 laminated QR stickers sized for laptops, tablets, water bottles and notebooks. Perfect for school and office kits.',
    category: 'LOST_ITEM',
    price: 199,
    compareAt: 299,
    icon: 'backpack',
    image: '/products/device-qr-stickers.png',
    features: [
      '6 laminated stickers per sheet',
      'Scratch & water resistant',
      'Great for school kits',
      'Anonymous finder chat',
    ],
    detailsSchema: DEVICE_SCHEMA,
    stock: 310,
    includesQrs: 6,
  },
  {
    slug: 'pvc-id-card',
    name: 'Personal PVC ID Card',
    description:
      'Photo-quality PVC identity card with QR - office, society, gym, travel. The scan page shows verified details with your field-level privacy rules.',
    category: 'PERSONAL',
    price: 399,
    compareAt: 599,
    icon: 'user-round',
    image: '/products/pvc-id-card.png',
    features: [
      'Printed name & QR on PVC',
      'Field-level privacy controls',
      'Scan alerts always on',
      'Horizontally split for wallet',
    ],
    detailsSchema: [
      f('fullName', 'Full name', 'text', true),
      f('phone', 'Mobile number', 'tel', true, '10-digit mobile'),
      f('bloodGroup', 'Blood group', 'select', false, undefined, undefined, BLOOD),
      f('emergencyContact', 'Emergency contact', 'tel', false, '10-digit mobile'),
      f('city', 'City', 'text', false, 'e.g. Jaipur'),
    ],
    stock: 250,
    includesQrs: 1,
  },
]

async function main() {
  let created = 0
  for (const [i, p] of CATALOG.entries()) {
    // Catalog prices are authored in whole rupees; store as paise (INR minor units).
    const price = p.price * 100
    const compareAt = p.compareAt != null ? p.compareAt * 100 : null
    const data = {
      name: p.name,
      description: p.description,
      category: p.category,
      price,
      compareAt,
      image: p.image ?? null,
      icon: p.icon,
      features: JSON.stringify(p.features),
      detailsSchema: JSON.stringify(p.detailsSchema),
      stock: p.stock,
      includesQrs: p.includesQrs,
      active: true,
      sortOrder: i,
    }
    const existing = await db.product.findUnique({ where: { slug: p.slug } })
    if (existing) {
      await db.product.update({ where: { slug: p.slug }, data })
      console.log('updated', p.slug)
    } else {
      await db.product.create({ data: { ...data, slug: p.slug } })
      created++
      console.log('created', p.slug)
    }
  }

  const settings = [
    { key: 'inventory.lowStockThreshold', value: '20' },
    { key: 'site.announcement', value: 'Festive offer - up to 45% off on all safety QR products. Free shipping across India.' },
    { key: 'site.announcement.enabled', value: 'true' },
  ]
  for (const s of settings) {
    await db.systemSetting.upsert({ where: { key: s.key }, update: { value: s.value }, create: s })
  }
  console.log(`done. created=${created}, total=${CATALOG.length}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
