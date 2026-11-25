# SECURITY.md

## Authentication architecture

- **Customers**: email + bcrypt (cost 12). Sessions: opaque token in httpOnly/SameSite=Lax cookie, sha256 digest stored in DB, 14-day TTL, per-session revocation, suspension blocks login.
- **Admins**: separate table + separate cookie (`qrsafe_admin_session`), 8-hour TTL. Login throttling (8/10min/IP), escalating lockout (5 failures → 15 min), optional-but-supported TOTP MFA (RFC 6238, no third-party dep). MFA enrolment via admin console; seed accounts have MFA disabled for demo access — enable before production.
- **Password reset (admin)**: no email provider configured; forgot-password creates a support-ticket reset request routed to the Super Admin, who issues a one-time hashed token. Workflow documented in admin support view.
- **API keys**: `sk_…` shown once at creation, sha256-hashed at rest, scoped, expiry + revocation.

## QR token security

- 144-bit CSPRNG token, base64url. QR encodes `{origin}/?scan=<token>`.
- Lookup via sha256 digest; raw token stored AES-256-GCM encrypted (key from `APP_SECRET` env, 32-byte derived). Raw tokens never logged, never sent in admin APIs, only decrypted for owner download/preview.
- Revocation permanently stops resolution; revoked responses are shape-compatible with not-found (no enumeration oracle).

## Privacy enforcement (default-deny)

- `src/lib/public-profile.ts` is the only producer of public scan payloads. Whitelist-driven: a field appears only if the owner explicitly enabled it AND it is on the safe-field list. Category and language are the only always-safe fields.
- Children: guardian consent recorded (ConsentRecord), no address/school fields exist in the public model at all — impossible to leak by construction.
- Medical alerts: never public unless a consent record exists AND `medicalAlertOn` is set.
- Admin APIs use operational-only `select` projections — private profile content, visibility maps, photos and tokens are structurally excluded from admin responses.
- Residential/delivery addresses stored separately (order shipping JSON) and never used in public output.

## Input handling

- Every mutating route validates with zod schemas; size limits on photo data-URLs (300KB server-side, client compresses to ≤200KB).
- Prisma parameterised queries (no raw SQL) — SQL injection safe.
- Rate limits: login 10/5min, register 6/10min, scan 60/min, found-report 5/30min, finder messages 15/10min, orders 8/30min, support 6/15min (in-memory; use Redis for multi-node).
- Ownership checks on every customer resource route (resource-level authorization).
- Admin permission checks via `requireAdmin(req, permission)` on every admin route; payment/refund actions re-check Finance permissions independently.

## Auditability

- `AdminAuditLog` hash-chained: each row hashes payload + previous hash; `verifyAuditChain()` detects tampering; surfaced in admin overview + audit view.
- Security events (AUTH_FAIL, ADMIN_FAIL, RATE_LIMIT, SUSPICIOUS) stored without PII (emails masked, IPs hashed, tokens never logged).

## Headers / transport

- HTTPS enforced at deployment layer (gateway terminates TLS). Enable HSTS + CSP at the edge for production.
- Cookies: httpOnly, SameSite=Lax, Secure in production.
- Recommendations before real deployment: CSP nonce policy, HSTS preload, bot protection on `/api/public/*`, database backups (litestream/pgBackRest), error monitoring.

## Honest limitations

- No real payment gateway (Razorpay integration point ready — set keys, replace confirm step).
- No email/SMS/WhatsApp provider configured; channels skipped with explicit `PROVIDER_NOT_CONFIGURED` events.
- In-memory rate limiting is per-instance.
- Webhook delivery queue does not yet execute outbound POSTs (signing secrets + endpoints stored securely).
- argon2id would be preferable to bcrypt; bcryptjs chosen for zero-native-build portability (documented trade-off).
