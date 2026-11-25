# DATABASE.md

Prisma + SQLite (`db/custom.db`). Production recommendation: PostgreSQL (schema is portable; only `@db.*` attributes would need review).

## Entity groups

**Auth** — `User` (customers, status, accessibility/preferences JSON), `Session` (hashed tokens, TTL, revocation).
**Admin** — `AdminUser` (roles, MFA secret, lockout counters), `AdminSession`, `AdminResetToken`, `AdminAuditLog` (hash chain: prevHash + hash).
**QR engine** — `QrIdentity` (purpose, status, tokenHash unique, encToken, theme, public fields, fieldVisibility JSON, contactActions JSON, scheduledChange), `QrStatusHistory`, `QrProfileVersion` (snapshots), `Collection`.
**Items** — `Item` (8-state lifecycle, warranty, maintenance, serial metadata), `TransferRecord` (ownership receipts).
**People** — `EmergencyProfile` (contacts JSON, medical alert + consent flag, guardian approval), `FamilyMember` (permissions JSON, verification, availability), `ConsentRecord` (auditable consents).
**Lost & Found** — `ScanEvent` (result, hashed IP, UA), `FoundReport`, `RecoveryCase` (9 statuses, timeline JSON), `CaseMessage` (flagged), `HandoverCode` (hashed, attempts, expiry).
**Commerce** — `Product` (admin-configurable, prices in paise), `Order` + `OrderItem` (server-side price authority), shipping JSON separated from QR data.
**Trust** — `SupportTicket` + `TicketMessage`, `SecurityEvent` (no PII), `AbuseReport`.
**Platform** — `SystemSetting` (kv), `ApiKey`, `WebhookEndpoint` (encrypted secret), `AutomationRule`, `ImportJob`.

## Invariants enforced in code

- Every customer resource query filters by `ownerId` after session resolution (no IDOR).
- `QrIdentity.tokenHash` unique — rotation rewrites both hash and encrypted token atomically.
- Deletes cascade from `User` (account deletion removes all owned data).
- `Order.paymentStatus` transitions guarded (refund only from PAID; cancel blocked for paid orders).
- Admin audit rows are append-only; no API mutates them.

## Operations

- Schema push: `bun run db:push`
- Seed fixtures (sandbox only): `bun run prisma/seed.ts`
- Indexes: owner/status/createdAt on hot tables (QrIdentity, ScanEvent, Notification, Order, RecoveryCase).
