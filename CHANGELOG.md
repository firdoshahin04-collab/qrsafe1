# CHANGELOG.md

## v1.0.0 — Initial platform delivery (25 Nov)

### Foundation
- Prisma schema: 30+ models across auth, admin, QR engine, items, people, lost & found, commerce, trust, platform config
- Crypto core: opaque QR tokens (sha256 lookup + AES-256-GCM storage), TOTP (RFC 6238), handover codes, hashed IPs
- Session auth for customers + admins (separate boundaries), 7-role admin permission system, in-memory rate limiting

### Backend (40+ route handlers)
- Customer: auth, QR CRUD + lifecycle + download + preview + versioning, items/collections/family/emergency, scans, lost & found (cases, messages, handover), notifications, orders, settings, security, account export/delete, bulk, import, analytics, automation, API keys, webhooks, consents
- Public: privacy-engine scan endpoint (approved fields only), found reports, secure messaging, products, demo QR, status page
- Admin: login (2-step MFA), overview, customers, QR operations, products, orders/payments/refunds (role-gated), support, security + abuse, staff, hash-chained audit logs, analytics, settings

### Frontend
- Marketing site: floating nav, CSS-3D hero with real functional demo QR, sticky scroll storytelling, live products + cart + checkout, interactive privacy demo, family showcase, dark trust section, FAQ + support, final CTA, sticky footer
- Customer dashboard: shell + 19 views (overview, QRs, QR detail with 8 tabs, items, collections, family, emergency, scans, lost & found, case detail with handover, recovery, messages, notifications, privacy, security, settings, orders, support, insights + developer tools + CSV import)
- Admin console: enterprise login (MFA), dark shell, 12 views with role-aware UI
- Public scan experience: lost-item + emergency states, EN/HI, theme/accent support, verified-domain indicator

### Security
- Default-deny privacy engine; server-side approved-profile builder
- Admin lockout, login throttling, uniform auth errors, security events (no PII)
- Hash-chained tamper-evident audit log with verification endpoint

### Documentation
- PROJECT_PLAN, FEATURE_STATUS, SECURITY, DATABASE, API, TESTING, UI_DESIGN_SYSTEM, ANIMATION_GUIDE, PAGE_DESIGN_CHECKLIST, this file

### Known gaps (documented, not hidden)
- Payment gateway / email / SMS / WhatsApp providers not configured (explicit skip records)
- Webhook outbound delivery queue + automation execution engine partial
- XLSX import pending; scheduled-QR cron executor pending
- SQLite for sandbox; PostgreSQL recommended for production
