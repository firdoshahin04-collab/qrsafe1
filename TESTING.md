# TESTING.md

Automated test suites are intentionally not included in this sandbox delivery (per environment constraints); the following were executed and verified manually against the running application. Re-run after changes.

## API-level test log (25 Nov session)

| # | Test | Result |
|---|---|---|
| 1 | Customer login (demo@qrsafe.in) | PASS |
| 2 | QR create (opaque token issued) | PASS |
| 3 | Public scan — approved fields only; private name absent from raw payload | PASS |
| 4 | Pause → scan returns state PAUSED | PASS |
| 5 | Revoke → scan returns state REVOKED (old token dead) | PASS |
| 6 | Found report → case CASE-… created | PASS |
| 7 | Owner notification (FOUND_REPORT) created | PASS |
| 8 | Secure finder message relayed without contact exposure | PASS |
| 9 | Admin login (Super Admin) → session cookie | PASS |
| 10 | Admin overview metrics from real records | PASS |
| 11 | Admin customers list (operational fields only) | PASS |
| 12 | Staff management + role labels | PASS |
| 13 | Audit logs + hash-chain verification | PASS |
| 14 | Registration via UI → empty dashboard | PASS |
| 15 | Dashboard overview (7 QRs, real counts) | PASS |
| 16 | QR list statuses (Active/Paused/Revoked badges) | PASS |
| 17 | Scanner preview (approved-fields-only dialog) | PASS |
| 18 | Public scan page (lost-item state, EN/HI toggle) | PASS |
| 19 | Lost & Found workspace + case detail (messages, workflow, handover generate → AWAITING_HANDOVER, expiry countdown) | PASS |
| 20 | Admin settings/security/payments/support endpoints | PASS |

## Negative tests
- Unauthenticated `/api/admin/*` → 401 on all routes.
- Order Manager calling staff management → 403.
- Admin QR/customer selects verified to exclude private fields (response contains no publicName/photo/visibility).
- Login throttling returns 429 with retry seconds; admin lockout after 5 failures returns 423.
- Suspended customer blocked at session resolution.

## Browser verification matrix
- Desktop 1280px: hero, sticky scroll story (6 steps), products with live DB prices, privacy demo toggles, dark security section, FAQ, footer — all render.
- Mobile 390px: no horizontal overflow (homepage + scan page), Sheet nav, single-column dashboard, 44px targets.
- Direct route loading: `/?scan=<token>`, `/?view=admin`, `/?view=auth` all boot correctly.
- No console errors; only a benign third-party notice about container positioning.

## Repeating the suite
Scripts in `/tmp` are ephemeral; the acceptance flows above are runnable via curl (see API.md examples) and take ~2 minutes to re-execute.
