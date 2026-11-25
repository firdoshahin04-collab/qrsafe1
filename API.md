# API.md

All responses: `{ ok: true, data }` or `{ ok: false, error }`. Cookies: `qrsafe_session` (customer), `qrsafe_admin_session` (admin). Rate limits per IP.

## Auth (customer)
- `POST /api/auth/register` {name,email,password,phone?,marketingConsent?} → 201 user
- `POST /api/auth/login` {email,password} → user · 401 uniform error · 403 suspended
- `POST /api/auth/logout`
- `GET /api/auth/me` → {user|null}

## QR engine (owner-only)
- `GET /api/qrs?q=&status=&purpose=&collection=&sort=` · `POST /api/qrs` {purpose,name,category,preset,publicName?,publicInstructions?,collectionId?,activate?} → qr + rawToken (once)
- `GET/PATCH/DELETE /api/qrs/:id` (PATCH versions profile; DELETE removes)
- `POST /api/qrs/:id/status` {action: activate|pause|resume|revoke|rotate|expire, reason?} → newToken on rotate
- `GET /api/qrs/:id/download?format=png|svg` (file)
- `GET /api/qrs/:id/preview` → approved-profile preview (state-aware)
- `POST /api/bulk` {ids[], action: pause|activate|move_collection|set_notifs, ...}

## Public scan (no auth)
- `GET /api/public/scan/:token` → {state: ACTIVE|PAUSED|REVOKED|NOT_FOUND, profile?, emergency?} — **approved fields only; hidden data never enters the response**
- `POST /api/public/found-report` {token, message?, placeFound?, foundAt?, reporterContact?, photo?}
- `POST /api/public/message` {token, message}
- `GET /api/public/products` · `GET /api/public/demo-qr` (homepage demo)

## Items / collections / family / emergency
- `GET/POST/PATCH/DELETE /api/items` (lifecycle states, duplicate warnings)
- `GET/POST/PATCH/DELETE /api/collections`
- `GET/POST/PATCH/DELETE /api/family` (permission matrix, verification, availability)
- `GET/POST/PATCH/DELETE /api/emergency` (contacts JSON, medical consent records)

## Lost & Found
- `GET /api/scans?qrId=&take=` (+6-month aggregate)
- `GET /api/lost-found` → lostItems, reports, cases, counts
- `GET/PATCH /api/cases/:id` · `POST /api/cases/:id` (owner message) · `PUT /api/cases/:id` {action: generate|verify, code?} (handover)

## Account / settings / trust
- `GET/PATCH /api/settings` · `POST /api/settings` (password change)
- `GET/DELETE /api/security` (sessions, revoke one/all)
- `GET /api/account` (JSON export) · `POST /api/account` {password} (delete account)
- `GET /api/privacy/consents` · `GET /api/analytics` · `GET /api/notifications` · `PATCH /api/notifications` (mark read)
- `GET/POST /api/support` · `GET/POST /api/support/:id`
- `GET/POST /api/orders` (server-side pricing)
- `GET/POST/PATCH/DELETE /api/automation` · `/api/api-keys` · `/api/webhooks` · `POST /api/import` · `GET /api/status-page`

## Admin (permission enforced per route)
- `POST /api/admin/auth/login` (step 1 → {mfaRequired, challenge} or session) · `PUT` (step 2 TOTP) · `DELETE` (logout) · `GET /api/admin/auth/me`
- `GET /api/admin/overview` · `/customers` (+PATCH suspend w/ reason) · `/qrs` (+PATCH disable w/ reason ≥10 chars) · `/products` (CRUD) · `/orders` (+PATCH status/payment/refund/note — Finance checks) · `/payments` · `/support` (+PATCH reply/status) · `/security` (+PATCH abuse) · `/staff` (Super-Admin-only create/role/suspend/revoke/reset) · `/audit-logs` (chain verify) · `/analytics` · `/settings`

## Example
```bash
curl -X POST /api/auth/login -d '{"email":"demo@qrsafe.in","password":"Demo@12345"}' -c jar
curl /api/qrs -b jar
curl /api/public/scan/<opaque-token>
```
