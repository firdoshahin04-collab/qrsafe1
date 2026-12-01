/**
 * PURPOSE REGISTRY - the "jarurat" engine.
 *
 * Every QR identity is created for a specific need (purpose). Each purpose
 * ships a deeply detailed, sectioned form whose every single field is
 * individually permission-controlled by the owner (like card controls in a
 * banking app). The registry is shared by:
 *   - the create wizard (renders the detailed form)
 *   - the permission manager (renders every field as a toggle)
 *   - the public profile builder (server - whitelists what scanners may see)
 *   - the public scan page (groups the approved data into neat sections)
 *
 * SECURITY MODEL: presence of a field in publicMeta does NOT expose it.
 * Exposure requires BOTH a filled value AND `fieldVisibility[key] === true`.
 */

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type FieldKind = 'text' | 'textarea' | 'tel' | 'email' | 'url' | 'select' | 'number'

export interface FieldDef {
  key: string
  label: string
  kind: FieldKind
  placeholder?: string
  hint?: string
  maxLength?: number
  options?: string[]
  required?: boolean
  /** Sensitive fields default to hidden - owner must switch them on. */
  sensitive?: boolean
  /** Contact-channel fields get call / mail / open shortcuts on the scan page. */
  channel?: 'call' | 'mail' | 'open'
  /** Which display section this field appears in. */
  section: string
}

export interface SectionDef {
  key: string
  label: string
  icon: string // lucide icon name, resolved by client maps
  description?: string
}

export interface PurposeDef {
  id: string
  label: string
  tagline: string
  description: string
  defaultAccent: string
  defaultTheme: string
  categories: string[]
  sections: SectionDef[]
  fields: FieldDef[]
  /** Base (legacy column) fields surfaced as toggles, in display order. */
  baseFields: Array<{
    key: 'publicName' | 'description' | 'instructions' | 'photo' | 'medicalAlert' | 'category'
    label: string
    hint?: string
    sensitive?: boolean
    section: string
  }>
  /** What the wizard shows before the detailed form. */
  wizardBlurb: string[]
}

/* ------------------------------------------------------------------ */
/* Shared section definitions                                          */
/* ------------------------------------------------------------------ */

const SEC_IDENTITY: SectionDef = { key: 'identity', label: 'Identity', icon: 'badge-check' }
const SEC_ITEM: SectionDef = { key: 'details', label: 'Details', icon: 'info' }
const SEC_CONTACT: SectionDef = {
  key: 'contact',
  label: 'Contact',
  icon: 'phone',
  description: 'Ways to reach the owner. Enable only what you are comfortable sharing.',
}
const SEC_SITUATION: SectionDef = { key: 'situation', label: 'Situation', icon: 'map-pin' }
const SEC_MEDICAL: SectionDef = {
  key: 'medical',
  label: 'Medical',
  icon: 'heart-pulse',
  description: 'Share only what a helper genuinely needs in an emergency.',
}
const SEC_EXTRA: SectionDef = { key: 'extra', label: 'Extras', icon: 'sparkles' }

/* ------------------------------------------------------------------ */
/* Purposes                                                            */
/* ------------------------------------------------------------------ */

export const PURPOSES: PurposeDef[] = [
  {
    id: 'LOST_ITEM',
    label: 'Lost & Found tag',
    tagline: 'Bags, wallets, electronics, keys, books, anything you carry',
    description:
      'Stick or clip this tag on anything you own. A finder scans it, sees exactly what you approved, and contacts you - without your private details ever being exposed.',
    defaultAccent: '#12B8A6',
    defaultTheme: 'minimal',
    wizardBlurb: [
      'Describe the item in detail so a genuine finder can recognise it.',
      'Choose contact channels and a return address if you want.',
      'Every field stays private until you personally switch it on.',
    ],
    categories: ['Electronics', 'Luggage', 'Wallet', 'Keys', 'Documents', 'Books', 'Jewellery', 'Sports gear', 'Other'],
    sections: [SEC_IDENTITY, SEC_ITEM, SEC_CONTACT, SEC_SITUATION, SEC_EXTRA],
    baseFields: [
      { key: 'publicName', label: 'Display name', section: 'identity', hint: 'Shown as the headline on the scan page.' },
      { key: 'category', label: 'Item category', section: 'identity' },
      { key: 'photo', label: 'Item photo', section: 'identity', sensitive: true, hint: 'A clear photo helps finders match the item.' },
      { key: 'description', label: 'Short description', section: 'details', sensitive: true },
      { key: 'instructions', label: 'Instructions for the finder', section: 'extra' },
    ],
    fields: [
      { key: 'brand', label: 'Brand', kind: 'text', placeholder: 'e.g. Safari, Apple, Wildcraft', maxLength: 60, section: 'details' },
      { key: 'model', label: 'Model / model number', kind: 'text', placeholder: 'e.g. iPhone 15 Pro', maxLength: 60, section: 'details' },
      { key: 'color', label: 'Colour', kind: 'text', placeholder: 'e.g. Navy blue with grey zips', maxLength: 60, section: 'details' },
      { key: 'serialNumber', label: 'Serial / IMEI number', kind: 'text', placeholder: 'Printed on the item or its box', maxLength: 80, section: 'details', sensitive: true, hint: 'Helps verify the real owner before handover.' },
      { key: 'contents', label: "What's inside (for bags & wallets)", kind: 'textarea', placeholder: 'e.g. Laptop charger, Aadhaar card, house keys...', maxLength: 400, section: 'details', sensitive: true },
      { key: 'uniqueMarks', label: 'Distinctive marks', kind: 'textarea', placeholder: 'Stickers, scratches, engraving, name initials...', maxLength: 300, section: 'details' },
      { key: 'purchaseDetails', label: 'Where & when you bought it', kind: 'text', placeholder: 'e.g. Croma, Pune - Jan 2025', maxLength: 120, section: 'details' },
      { key: 'ownerName', label: 'Owner name', kind: 'text', placeholder: 'e.g. Shivam Kumar', maxLength: 60, section: 'contact' },
      { key: 'ownerPhone', label: 'Primary phone', kind: 'tel', placeholder: '10-digit mobile number', maxLength: 20, section: 'contact', channel: 'call' },
      { key: 'altPhone', label: 'Alternate phone', kind: 'tel', placeholder: 'Family / friend number', maxLength: 20, section: 'contact', channel: 'call' },
      { key: 'ownerEmail', label: 'Email', kind: 'email', placeholder: 'you@example.in', maxLength: 120, section: 'contact', channel: 'mail' },
      { key: 'returnAddress', label: 'Return address', kind: 'textarea', placeholder: 'House / street / city / pincode', maxLength: 300, section: 'situation', sensitive: true, hint: 'Shown only if you enable it - courier-friendly full address.' },
      { key: 'dropOffPoint', label: 'Nearest drop-off point', kind: 'text', placeholder: 'e.g. Guard desk, Tower A reception', maxLength: 120, section: 'situation' },
      { key: 'lastSeen', label: 'Where you last remember it', kind: 'text', placeholder: 'e.g. Flight AI-836, seat 22C', maxLength: 120, section: 'situation' },
      { key: 'reward', label: 'Reward offer', kind: 'text', placeholder: 'e.g. Rs. 500 thank-you reward', maxLength: 100, section: 'extra' },
    ],
  },
  {
    id: 'LUGGAGE',
    label: 'Travel & luggage tag',
    tagline: 'Suitcases, backpacks, trolleys, duffels, flight trips',
    description:
      'Airport-proof luggage identity. If your bag lands in the wrong city, whoever scans it instantly sees your flight details and the fastest way to reunite you.',
    defaultAccent: '#0EA5A0',
    defaultTheme: 'professional',
    wizardBlurb: [
      'Fill your trip details so airport staff can route the bag to you.',
      'Add what is packed inside - privately if you prefer.',
      'Your phone stays hidden behind tap-to-call unless you reveal it.',
    ],
    categories: ['Check-in suitcase', 'Cabin bag', 'Backpack', 'Duffel', 'Laptop bag', 'Other'],
    sections: [SEC_IDENTITY, SEC_CONTACT, SEC_SITUATION, SEC_ITEM, SEC_EXTRA],
    baseFields: [
      { key: 'publicName', label: 'Display name', section: 'identity', hint: 'e.g. "Blue trolley - Shivam".' },
      { key: 'category', label: 'Bag type', section: 'identity' },
      { key: 'photo', label: 'Bag photo', section: 'identity', sensitive: true },
      { key: 'description', label: 'Short description', section: 'details', sensitive: true },
      { key: 'instructions', label: 'Instructions for the finder', section: 'extra' },
    ],
    fields: [
      { key: 'ownerName', label: 'Traveller name', kind: 'text', placeholder: 'As printed on the tag', maxLength: 60, section: 'contact' },
      { key: 'ownerPhone', label: 'Primary phone (with country code)', kind: 'tel', placeholder: '+91 98XXX XXXXX', maxLength: 24, section: 'contact', channel: 'call' },
      { key: 'altPhone', label: 'Alternate phone', kind: 'tel', placeholder: 'Family member in India', maxLength: 24, section: 'contact', channel: 'call' },
      { key: 'ownerEmail', label: 'Email', kind: 'email', placeholder: 'you@example.in', maxLength: 120, section: 'contact', channel: 'mail' },
      { key: 'flightNumber', label: 'Flight / train / bus number', kind: 'text', placeholder: 'e.g. AI-836 / 12951', maxLength: 40, section: 'situation' },
      { key: 'travelDates', label: 'Travel dates', kind: 'text', placeholder: 'e.g. 10 Dec - 18 Dec', maxLength: 60, section: 'situation' },
      { key: 'destination', label: 'Destination city & hotel', kind: 'text', placeholder: 'e.g. Goa - Hotel Faleza', maxLength: 140, section: 'situation' },
      { key: 'homeCity', label: 'Home city', kind: 'text', placeholder: 'e.g. Patna, Bihar', maxLength: 80, section: 'situation' },
      { key: 'address', label: 'Full home address', kind: 'textarea', placeholder: 'For couriering the bag back', maxLength: 300, section: 'situation', sensitive: true },
      { key: 'contents', label: 'What is packed inside', kind: 'textarea', placeholder: 'Clothes, medicines, gadgets...', maxLength: 400, section: 'details', sensitive: true },
      { key: 'lockType', label: 'Lock type', kind: 'select', options: ['No lock', 'Zip lock', 'Combination lock', 'Key lock', 'TSA lock'], section: 'details' },
      { key: 'weightMark', label: 'Weight / size', kind: 'text', placeholder: 'e.g. 23 kg, 65cm trolley', maxLength: 60, section: 'details' },
      { key: 'uniqueMarks', label: 'Distinctive marks', kind: 'textarea', placeholder: 'Red ribbon, DXB sticker, broken wheel...', maxLength: 300, section: 'details' },
      { key: 'reward', label: 'Reward offer', kind: 'text', placeholder: 'e.g. Rs. 1000 reward', maxLength: 100, section: 'extra' },
    ],
  },
  {
    id: 'PET',
    label: 'Pet ID tag',
    tagline: 'Dogs, cats, birds - collar tags that speak when pets cannot',
    description:
      'A scanned pet tag shows the pet\u2019s name, medical needs and your number instantly - so a good samaritan can care for and return your best friend fast.',
    defaultAccent: '#F59E0B',
    defaultTheme: 'friendly',
    wizardBlurb: [
      'Vets and finders see exactly the care details you approve.',
      'Microchip and medical info stay private until you enable them.',
      'Tap-to-call buttons make reaching you effortless.',
    ],
    categories: ['Dog', 'Cat', 'Bird', 'Rabbit', 'Other'],
    sections: [SEC_IDENTITY, SEC_CONTACT, SEC_MEDICAL, SEC_ITEM, SEC_EXTRA],
    baseFields: [
      { key: 'publicName', label: 'Display name', section: 'identity', hint: 'Usually the pet\u2019s name.' },
      { key: 'category', label: 'Animal', section: 'identity' },
      { key: 'photo', label: 'Pet photo', section: 'identity', sensitive: true },
      { key: 'description', label: 'About your pet', section: 'details', sensitive: true },
      { key: 'instructions', label: 'Care instructions', section: 'extra' },
    ],
    fields: [
      { key: 'petName', label: 'Pet name', kind: 'text', placeholder: 'e.g. Simba', maxLength: 40, section: 'identity' },
      { key: 'breed', label: 'Breed', kind: 'text', placeholder: 'e.g. Golden Retriever', maxLength: 60, section: 'details' },
      { key: 'age', label: 'Age', kind: 'text', placeholder: 'e.g. 3 years', maxLength: 30, section: 'details' },
      { key: 'color', label: 'Colour & markings', kind: 'text', placeholder: 'e.g. Cream with black ears', maxLength: 80, section: 'details' },
      { key: 'temperament', label: 'Temperament', kind: 'textarea', placeholder: 'Friendly, scared of loud noises, may run...', maxLength: 300, section: 'details' },
      { key: 'medicalNeeds', label: 'Medical needs', kind: 'textarea', placeholder: 'Daily insulin, deaf in one ear...', maxLength: 300, section: 'medical', sensitive: true },
      { key: 'allergies', label: 'Allergies', kind: 'text', placeholder: 'e.g. Chicken allergy', maxLength: 120, section: 'medical', sensitive: true },
      { key: 'feeding', label: 'Feeding notes', kind: 'textarea', placeholder: 'Only boiled chicken, twice a day', maxLength: 200, section: 'medical' },
      { key: 'microchip', label: 'Microchip number', kind: 'text', placeholder: '15-digit chip number', maxLength: 40, section: 'medical', sensitive: true },
      { key: 'vetName', label: 'Vet / clinic name', kind: 'text', placeholder: 'e.g. Dr. Mehta Pet Clinic', maxLength: 80, section: 'medical' },
      { key: 'vetPhone', label: 'Vet phone', kind: 'tel', placeholder: 'Clinic number', maxLength: 20, section: 'medical', channel: 'call' },
      { key: 'ownerName', label: 'Owner name', kind: 'text', placeholder: 'Your name', maxLength: 60, section: 'contact' },
      { key: 'ownerPhone', label: 'Primary phone', kind: 'tel', placeholder: '10-digit mobile number', maxLength: 20, section: 'contact', channel: 'call' },
      { key: 'altPhone', label: 'Alternate phone', kind: 'tel', placeholder: 'Backup number', maxLength: 20, section: 'contact', channel: 'call' },
      { key: 'ownerEmail', label: 'Email', kind: 'email', placeholder: 'you@example.in', maxLength: 120, section: 'contact', channel: 'mail' },
      { key: 'address', label: 'Home area', kind: 'text', placeholder: 'e.g. Kankarbagh, Patna', maxLength: 120, section: 'situation' },
      { key: 'reward', label: 'Reward offer', kind: 'text', placeholder: 'e.g. Rs. 2000 reward', maxLength: 100, section: 'extra' },
    ],
  },
  {
    id: 'VEHICLE',
    label: 'Vehicle tag',
    tagline: 'Cars, bikes, scooters - parking, towing & emergency help',
    description:
      'Dashboard or number-plate tag. Guards, neighbours or anyone can scan to reach you when your vehicle is blocking, towed, or needs urgent attention.',
    defaultAccent: '#3B82F6',
    defaultTheme: 'professional',
    wizardBlurb: [
      'Solve the classic "whose car is this?" problem in seconds.',
      'Share your parking spot so guards can call instead of towing.',
      'Add insurance details privately if you want roadside help.',
    ],
    categories: ['Car', 'Bike', 'Scooter', 'Bicycle', 'Commercial vehicle', 'Other'],
    sections: [SEC_IDENTITY, SEC_CONTACT, SEC_SITUATION, SEC_ITEM, SEC_EXTRA],
    baseFields: [
      { key: 'publicName', label: 'Display name', section: 'identity', hint: 'e.g. "Honda City - HR26 white".' },
      { key: 'category', label: 'Vehicle type', section: 'identity' },
      { key: 'photo', label: 'Vehicle photo', section: 'identity', sensitive: true },
      { key: 'description', label: 'Short description', section: 'details', sensitive: true },
      { key: 'instructions', label: 'Instructions (guards / finders)', section: 'extra' },
    ],
    fields: [
      { key: 'makeModel', label: 'Make & model', kind: 'text', placeholder: 'e.g. Honda City VX', maxLength: 60, section: 'details' },
      { key: 'color', label: 'Colour', kind: 'text', placeholder: 'e.g. Pearl white', maxLength: 40, section: 'details' },
      { key: 'plate', label: 'Number plate', kind: 'text', placeholder: 'e.g. BR01 AB 1234', maxLength: 30, section: 'details' },
      { key: 'parkingSpot', label: 'Usual parking spot', kind: 'text', placeholder: 'e.g. Tower B, P2-118', maxLength: 100, section: 'situation' },
      { key: 'societyName', label: 'Society / office', kind: 'text', placeholder: 'e.g. Green Residency', maxLength: 100, section: 'situation' },
      { key: 'ownerName', label: 'Owner name', kind: 'text', placeholder: 'Your name', maxLength: 60, section: 'contact' },
      { key: 'ownerPhone', label: 'Primary phone', kind: 'tel', placeholder: '10-digit mobile number', maxLength: 20, section: 'contact', channel: 'call' },
      { key: 'altPhone', label: 'Alternate phone', kind: 'tel', placeholder: 'Family / driver number', maxLength: 20, section: 'contact', channel: 'call' },
      { key: 'ownerEmail', label: 'Email', kind: 'email', placeholder: 'you@example.in', maxLength: 120, section: 'contact', channel: 'mail' },
      { key: 'insuranceProvider', label: 'Insurance provider', kind: 'text', placeholder: 'e.g. ICICI Lombard', maxLength: 80, section: 'extra', sensitive: true },
      { key: 'roadsideAssist', label: 'Roadside assistance number', kind: 'tel', placeholder: 'Insurer helpline', maxLength: 24, section: 'extra', channel: 'call' },
      { key: 'bloodGroupNote', label: 'Blood group (accident help)', kind: 'select', options: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-', 'Prefer not to say'], section: 'extra', sensitive: true },
    ],
  },
  {
    id: 'EMERGENCY',
    label: 'Emergency profile',
    tagline: 'Medical ID, child & elder safety, accident response',
    description:
      'One scan gives a helper everything that matters in the first 10 minutes: who you are, whom to call, your blood group and critical medical facts - nothing more.',
    defaultAccent: '#EF4444',
    defaultTheme: 'emergency',
    wizardBlurb: [
      'Fill the first-10-minutes facts a stranger would need.',
      'Add multiple emergency contacts with tap-to-call buttons.',
      'Sensitive medical info is opt-in per field, always.',
    ],
    categories: ['For myself', 'For a child', 'For an elder', 'For a patient'],
    sections: [SEC_IDENTITY, SEC_CONTACT, SEC_MEDICAL, SEC_SITUATION, SEC_EXTRA],
    baseFields: [
      { key: 'publicName', label: 'Person\u2019s name', section: 'identity' },
      { key: 'category', label: 'Profile type', section: 'identity' },
      { key: 'photo', label: 'Photo', section: 'identity', sensitive: true },
      { key: 'description', label: 'About the person', section: 'details', sensitive: true },
      { key: 'medicalAlert', label: 'Critical medical alert banner', section: 'medical', sensitive: true, hint: 'Big red banner on the scan page - e.g. "Insulin dependent".' },
      { key: 'instructions', label: 'What a helper should do first', section: 'extra' },
    ],
    fields: [
      { key: 'relation', label: 'Relation to you', kind: 'select', options: ['Myself', 'Spouse', 'Son', 'Daughter', 'Father', 'Mother', 'Other family'], section: 'identity' },
      { key: 'age', label: 'Age', kind: 'text', placeholder: 'e.g. 68 years', maxLength: 20, section: 'identity' },
      { key: 'bloodGroup', label: 'Blood group', kind: 'select', options: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-', 'Unknown'], section: 'medical' },
      { key: 'conditions', label: 'Chronic conditions', kind: 'textarea', placeholder: 'Diabetes, epilepsy, heart surgery 2023...', maxLength: 400, section: 'medical', sensitive: true },
      { key: 'allergies', label: 'Allergies', kind: 'textarea', placeholder: 'Penicillin, peanuts...', maxLength: 200, section: 'medical', sensitive: true },
      { key: 'medications', label: 'Current medications', kind: 'textarea', placeholder: 'Metformin 500mg, morning & night', maxLength: 300, section: 'medical', sensitive: true },
      { key: 'implants', label: 'Implants / special notes', kind: 'text', placeholder: 'Pacemaker, cochlear implant...', maxLength: 140, section: 'medical', sensitive: true },
      { key: 'doctorName', label: 'Doctor / hospital', kind: 'text', placeholder: 'e.g. Dr. Rao - AIIMS Patna', maxLength: 100, section: 'medical' },
      { key: 'doctorPhone', label: 'Doctor phone', kind: 'tel', placeholder: 'Clinic number', maxLength: 20, section: 'medical', channel: 'call' },
      { key: 'homeAddress', label: 'Home address', kind: 'textarea', placeholder: 'So the helper knows where family lives', maxLength: 300, section: 'situation', sensitive: true },
      { key: 'insuranceProvider', label: 'Insurance provider', kind: 'text', placeholder: 'e.g. Star Health', maxLength: 80, section: 'extra', sensitive: true },
      { key: 'policyNumber', label: 'Policy number', kind: 'text', placeholder: 'Cashless claim reference', maxLength: 60, section: 'extra', sensitive: true },
    ],
  },
  {
    id: 'PERSONAL',
    label: 'Digital visiting card',
    tagline: 'Personal ID, business card, creator & freelancer profile',
    description:
      'Your pocket business card. Print it on your desk, laptop or diary - one scan and clients get your role, links and the best way to contact you.',
    defaultAccent: '#8B5CF6',
    defaultTheme: 'professional',
    wizardBlurb: [
      'Build a rich digital card with links and channels.',
      'Clients see only what a business card should show.',
      'Update anytime - printed QRs never go stale.',
    ],
    categories: ['Personal ID', 'Business card', 'Creator profile', 'Freelancer', 'Student ID'],
    sections: [SEC_IDENTITY, SEC_CONTACT, SEC_ITEM, SEC_EXTRA],
    baseFields: [
      { key: 'publicName', label: 'Full name', section: 'identity' },
      { key: 'category', label: 'Card type', section: 'identity' },
      { key: 'photo', label: 'Profile photo', section: 'identity', sensitive: true },
      { key: 'description', label: 'Bio / about', section: 'details' },
      { key: 'instructions', label: 'Best time & way to reach', section: 'extra' },
    ],
    fields: [
      { key: 'headline', label: 'Headline / role', kind: 'text', placeholder: 'e.g. Product Designer @ Acme', maxLength: 80, section: 'identity' },
      { key: 'company', label: 'Company / organisation', kind: 'text', placeholder: 'e.g. Acme Studios', maxLength: 80, section: 'identity' },
      { key: 'phone', label: 'Phone', kind: 'tel', placeholder: '10-digit mobile number', maxLength: 20, section: 'contact', channel: 'call' },
      { key: 'whatsapp', label: 'WhatsApp number', kind: 'tel', placeholder: 'Number with country code', maxLength: 24, section: 'contact', channel: 'call' },
      { key: 'email', label: 'Email', kind: 'email', placeholder: 'you@example.in', maxLength: 120, section: 'contact', channel: 'mail' },
      { key: 'website', label: 'Website', kind: 'url', placeholder: 'https://yoursite.in', maxLength: 160, section: 'contact', channel: 'open' },
      { key: 'linkedin', label: 'LinkedIn', kind: 'url', placeholder: 'https://linkedin.com/in/you', maxLength: 160, section: 'contact', channel: 'open' },
      { key: 'instagram', label: 'Instagram / social', kind: 'url', placeholder: 'https://instagram.com/you', maxLength: 160, section: 'contact', channel: 'open' },
      { key: 'location', label: 'City / location', kind: 'text', placeholder: 'e.g. Bengaluru, India', maxLength: 80, section: 'situation' },
      { key: 'languages', label: 'Languages', kind: 'text', placeholder: 'Hindi, English', maxLength: 80, section: 'extra' },
      { key: 'skills', label: 'Skills / services', kind: 'textarea', placeholder: 'Logo design, Webflow, SEO...', maxLength: 300, section: 'extra' },
    ],
  },
]

/* ------------------------------------------------------------------ */
/* Lookup helpers                                                      */
/* ------------------------------------------------------------------ */

const BY_ID: Record<string, PurposeDef> = Object.fromEntries(PURPOSES.map((p) => [p.id, p]))

/** Legacy purposes created before the registry existed. */
export const PURPOSE_LABELS: Record<string, string> = {
  ...Object.fromEntries(PURPOSES.map((p) => [p.id, p.label])),
}

export function getPurpose(id: string): PurposeDef | null {
  return BY_ID[id] ?? null
}

export function purposeLabel(id: string): string {
  return BY_ID[id]?.label ?? PURPOSE_LABELS[id] ?? id
}

export function allSections(purpose: PurposeDef): SectionDef[] {
  return purpose.sections
}

/** All toggle-able fields (base + custom) for the permission manager. */
export interface PermissionRow {
  key: string
  label: string
  hint?: string
  sensitive: boolean
  section: string
  isBase: boolean
}

export function permissionRows(purpose: PurposeDef): PermissionRow[] {
  return [
    ...purpose.baseFields.map((f) => ({
      key: f.key,
      label: f.label,
      hint: f.hint,
      sensitive: !!f.sensitive,
      section: f.section,
      isBase: true,
    })),
    ...purpose.fields.map((f) => ({
      key: f.key,
      label: f.label,
      hint: f.hint,
      sensitive: !!f.sensitive,
      section: f.section,
      isBase: false,
    })),
  ]
}

/** Field -> value preview for the permission manager. */
export function baseFieldValue(qr: {
  publicName: string | null
  description: string | null
  publicInstructions: string | null
  photo: string | null
  medicalAlert: string | null
  category: string
}, key: string): string | null {
  switch (key) {
    case 'publicName':
      return qr.publicName
    case 'description':
      return qr.description
    case 'instructions':
      return qr.publicInstructions
    case 'photo':
      return qr.photo
    case 'medicalAlert':
      return qr.medicalAlert
    case 'category':
      return qr.category
    default:
      return null
  }
}

/* ------------------------------------------------------------------ */
/* Visibility defaults                                                 */
/* ------------------------------------------------------------------ */

export interface VisibilityPreset {
  id: string
  label: string
  description: string
  /** Which field keys the preset turns on (custom fields follow rules below). */
  rule: 'minimal' | 'balanced' | 'open' | 'emergency'
}

export const VISIBILITY_PRESETS: VisibilityPreset[] = [
  {
    id: 'minimal',
    rule: 'minimal',
    label: 'Maximum privacy',
    description: 'Only the headline and category show. Contact happens through secure in-app actions.',
  },
  {
    id: 'balanced',
    rule: 'balanced',
    label: 'Balanced (recommended)',
    description: 'Name, category, instructions and the contact channels you filled. Sensitive facts stay hidden.',
  },
  {
    id: 'open',
    rule: 'open',
    label: 'Fully open',
    description: 'Everything you filled is visible to scanners. Best for visiting cards and pet tags.',
  },
  {
    id: 'emergency',
    rule: 'emergency',
    label: 'Emergency essentials',
    description: 'Tuned for emergency profiles: identity, contacts and care instructions visible.',
  },
]

/**
 * Build the initial fieldVisibility map for a purpose given the values the
 * owner just entered. Rules:
 *  - base fields: on when a value exists (except photo/description/medical
 *    which are sensitive and follow the preset),
 *  - custom fields: on when filled, OFF when sensitive (unless 'open'),
 *  - phone/email/url channels: on when filled for 'balanced'/'open'/'emergency'.
 */
export function buildInitialVisibility(
  purposeId: string,
  preset: string,
  values: {
    publicName?: string | null
    description?: string | null
    instructions?: string | null
    photo?: string | null
    medicalAlert?: string | null
    custom: Record<string, string>
  },
): Record<string, boolean> {
  const purpose = getPurpose(purposeId)
  if (!purpose) return {}
  const vis: Record<string, boolean> = {}
  const isEmergencyProfile = purposeId === 'EMERGENCY'
  const p: VisibilityPreset['rule'] =
    preset === 'minimal' ? 'minimal' :
    preset === 'open' ? 'open' :
    (preset === 'emergency' || isEmergencyProfile) ? 'emergency' : 'balanced'

  // Base fields
  vis.publicName = !!values.publicName // headline; owner controls content
  vis.category = true
  vis.photo = p === 'open' && !!values.photo
  vis.description = (p === 'open' || p === 'balanced') && !!values.description
  vis.instructions = p !== 'minimal' ? !!values.instructions : false
  vis.medicalAlert = !!values.medicalAlert // explicitly entered alerts are intentional
  vis.language = false

  // Custom fields
  for (const f of purpose.fields) {
    const filled = !!(values.custom[f.key] && String(values.custom[f.key]).trim())
    if (!filled) {
      vis[f.key] = false
      continue
    }
    if (f.sensitive) vis[f.key] = p === 'open'
    else if (p === 'minimal') vis[f.key] = false
    else if (p === 'balanced') vis[f.key] = f.channel ? true : f.section === 'contact' || f.section === 'identity' || f.section === 'situation'
    else vis[f.key] = true // open / emergency
  }

  return vis
}

/** Count of visible fields for the permission manager summary. */
export function countVisible(rows: PermissionRow[], vis: Record<string, boolean>): number {
  return rows.filter((r) => vis[r.key] === true).length
}
