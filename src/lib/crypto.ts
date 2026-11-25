import crypto from 'crypto'

// ---------------------------------------------------------------------------
// APP SECRET: in production set APP_SECRET env. Derived fallback for sandbox.
// ---------------------------------------------------------------------------
const SECRET = process.env.APP_SECRET || 'qrsafe-dev-secret-do-not-use-in-production'
const KEY = crypto.createHash('sha256').update(SECRET).digest() // 32 bytes for AES-256

/** Generate an opaque, unpredictable URL-safe bearer token (never contains PII). */
export function generateToken(bytes = 18): string {
  return crypto.randomBytes(bytes).toString('base64url')
}

/** Deterministic SHA-256 digest used for token lookup. */
export function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex')
}

/** AES-256-GCM encryption -> single string payload iv.tag.ciphertext (base64url parts). */
export function encrypt(plain: string): string {
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', KEY, iv)
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return [iv.toString('base64url'), tag.toString('base64url'), enc.toString('base64url')].join('.')
}

export function decrypt(payload: string): string {
  const [ivB, tagB, dataB] = payload.split('.')
  if (!ivB || !tagB || !dataB) throw new Error('Invalid encrypted payload')
  const decipher = crypto.createDecipheriv('aes-256-gcm', KEY, Buffer.from(ivB, 'base64url'))
  decipher.setAuthTag(Buffer.from(tagB, 'base64url'))
  return Buffer.concat([decipher.update(Buffer.from(dataB, 'base64url')), decipher.final()]).toString('utf8')
}

/** Hash IP for privacy-preserving storage. */
export function hashIp(ip: string | null | undefined): string | null {
  if (!ip) return null
  return sha256(ip + SECRET).slice(0, 24)
}

// ---------------------------------------------------------------------------
// TOTP (RFC 6238) - implemented with Node crypto, no extra dependencies.
// ---------------------------------------------------------------------------
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export function base32Encode(buf: Buffer): string {
  let bits = 0
  let value = 0
  let out = ''
  for (const byte of buf) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31]
  return out
}

export function base32Decode(s: string): Buffer {
  let bits = 0
  let value = 0
  const out: number[] = []
  for (const c of s.replace(/=+$/, '').toUpperCase()) {
    const idx = B32.indexOf(c)
    if (idx === -1) continue
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return Buffer.from(out)
}

export function generateTotpSecret(): string {
  return base32Encode(crypto.randomBytes(20))
}

export function totpCode(secretB32: string, timeStep = Math.floor(Date.now() / 30000)): string {
  const key = base32Decode(secretB32)
  const buf = Buffer.alloc(8)
  buf.writeBigUInt64BE(BigInt(timeStep))
  const hmac = crypto.createHmac('sha1', key).update(buf).digest()
  const offset = hmac[hmac.length - 1] & 0xf
  const bin =
    ((hmac[offset] & 0x7f) << 24) |
    (hmac[offset + 1] << 16) |
    (hmac[offset + 2] << 8) |
    hmac[offset + 3]
  return String(bin % 1000000).padStart(6, '0')
}

/** Verify a 6-digit TOTP with +/-1 step window. */
export function verifyTotp(secretB32: string, code: string): boolean {
  const step = Math.floor(Date.now() / 30000)
  for (const s of [step - 1, step, step + 1]) {
    if (totpCode(secretB32, s) === code.trim()) return true
  }
  return false
}

export function totpUri(email: string, secret: string, issuer = 'QRSafe'): string {
  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`
}

// ---------------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------------

/** 6-digit single-use handover code. */
export function generateHandoverCode(): string {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0')
}

export function randomRef(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`
}

export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a)
  const bb = Buffer.from(b)
  if (ba.length !== bb.length) return false
  return crypto.timingSafeEqual(ba, bb)
}
