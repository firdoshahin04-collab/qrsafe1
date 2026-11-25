# PROJECT_PLAN.md — QRSafe Platform

Private QR Identity + Smart Lost & Found + Family Emergency platform (primary market: India).

## Environments (single-route application shell)

| Environment | Access | Entry |
|---|---|---|
| Public marketing website | Open | `/` (view: home) |
| Customer dashboard | Session cookie | Sign in → `view: dashboard` (deep link `/?view=dashboard`) |
| Public scan experience | Open (opaque token) | `/?scan=<token>` — encoded inside every physical QR |
| Admin console | Separate admin session | `/?view=admin` |

## Architecture

- Next.js 16 App Router + TypeScript, Tailwind 4 + shadcn/ui (New York), framer-motion, zustand, recharts
- Prisma + SQLite (`db/custom.db`), all backend logic in `/api/*` route handlers (no server actions)
- Sessions: httpOnly cookies, sha256-hashed tokens in DB, TTL 14d (customer) / 8h (admin)
- QR tokens: 144-bit opaque random, stored as sha256 digest (lookup) + AES-256-GCM encrypted (owner download)
- Admin audit log: hash-chained (tamper-evident), verified via `/api/admin/audit-logs`

## Module map

- `src/lib/` crypto, auth, permissions (7 admin roles), rate-limit, audit chain, notify, public-profile privacy engine
- `src/app/api/` auth, qrs, items, collections, family, emergency, scans, cases, notifications, orders, support, settings, security, account, bulk, import, analytics, automation, api-keys, webhooks, privacy, status-page, public/*, admin/*
- `src/components/` marketing (14 sections), dashboard (shell + 19 views), admin (login + shell + 12 views), scan experience

## Development phases completed

1. Foundation (schema, auth, crypto, sessions, permissions) — done
2. QR engine (tokens, lifecycle, download, versioning) — done
3. Privacy system (field-level visibility, presets, server-side approved-profile builder) — done
4. Public scanner (lost-item + emergency states, found reports, secure relay) — done
5. Lost & Found (recovery cases, messaging, single-use handover codes) — done
6. Family/emergency management (guardian consent, contact verification, availability) — done
7. Commerce (products from DB, cart, orders with server-side price authority, admin order ops) — done
8. Admin console (roles, staff, audit, security events, settings, analytics) — done
9. Marketing site (cinematic scroll storytelling, live privacy demo, real demo QR) — done
10. Additional features (40-module programme — see FEATURE_STATUS.md) — core set live, remainder documented

## Known environment constraints

- Payment gateway, email/SMS/WhatsApp providers: not configured in this sandbox. Orders run in PENDING_MANUAL mode; channels recorded as SKIPPED with explicit reason. Integration points are ready (see SECURITY.md).
- PostgreSQL recommended for production; SQLite used for the sandbox demo.
