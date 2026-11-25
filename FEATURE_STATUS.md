# FEATURE_STATUS.md

Status legend: WORKING (implemented, browser/API verified) · PARTIAL (core works, limited scope) · NOT CONFIGURED (integration point ready, external credentials missing).

## Core platform

| Feature | Status | Notes |
|---|---|---|
| Customer registration / login / logout | WORKING | bcrypt cost 12, uniform login errors, rate limited |
| Session management | WORKING | hashed tokens, revoke one/all, TTL, security page |
| QR creation + opaque tokens | WORKING | 144-bit token, sha256 lookup, AES-GCM stored |
| QR lifecycle (activate/pause/resume/revoke/expire/rotate) | WORKING | verified: paused + revoked stop revealing profile |
| QR download PNG/SVG | WORKING | encodes `{origin}/?scan=<token>` |
| QR profile versioning + rollback | WORKING | snapshot per edit, restore from detail tab |
| Field-level privacy controls + presets | WORKING | server-side approved-profile builder (default-deny) |
| Public scan: lost-item state | WORKING | approved fields only; verified in browser |
| Public scan: emergency state | WORKING | guardian contacts, medical alert, EN/HI toggle, tel: only when dialable |
| Public scan: paused/revoked/unknown states | WORKING | verified via API |
| Found reports (no registration) | WORKING | rate limited, photo upload validated |
| Secure owner-finder relay | WORKING | no contact disclosure, spam flagging |
| Recovery cases + timeline | WORKING | 9 statuses, auto item state sync |
| Single-use handover codes | WORKING | hashed, 24h expiry, 5-attempt cap |
| Notifications (in-app) | WORKING | event-driven, per-type prefs, mark read |
| Email / SMS / WhatsApp delivery | NOT CONFIGURED | recorded as SKIPPED (provider credentials absent) |
| Emergency profiles + medical consent | WORKING | explicit opt-in consent records |
| Family members + permissions matrix | WORKING | guardian consent for children recorded |
| Contact verification + availability | WORKING | re-verify on phone change, fallback contact |
| Collections | WORKING | CRUD, QR assignment, bulk move |
| Item lifecycle (8 states) + transfer receipts | WORKING | sold/gifted suggestions, transfer records |
| Warranty + maintenance reminders | WORKING | badges, ICS calendar export |
| Duplicate item detection | WORKING | serial/ref match warnings |
| Bulk QR actions | WORKING | per-QR ownership validation |
| CSV import | PARTIAL | client parse + validation + preview; XLSX not yet |
| Privacy-preserving analytics | WORKING | monthly aggregates, category breakdown |
| Data export / account deletion | WORKING | JSON export, password-confirmed cascade delete |
| Products catalogue (admin-configurable) | WORKING | no hardcoded prices |
| Cart + checkout + orders | WORKING | server-side price authority |
| Payment gateway | NOT CONFIGURED | PENDING_MANUAL (UPI manual confirm / COD) |
| Support tickets | WORKING | visitor + customer + admin reply loop |
| Admin console (12 views) | WORKING | role-aware UI + server enforcement |
| Admin roles (7) + least privilege | WORKING | permission checks on every admin API |
| Admin MFA (TOTP) | WORKING | RFC 6238 impl; enrolment in admin flow; seed admins without MFA for demo access |
| Admin lockout + throttling | WORKING | 5 fails → 15 min lock |
| Audit log (hash-chained) | WORKING | chain verification endpoint |
| Staff management | WORKING | Super-Admin-only provisioning, session revocation |
| Security events + abuse reports | WORKING | feed + review workflow |
| System settings + status page | WORKING | maintenance mode reflected on /api/status-page |
| API keys (scoped) | WORKING | sha256 stored, secret shown once |
| Signed webhooks | PARTIAL | https-only endpoints, encrypted secret; delivery queue not yet executing outbound calls |
| Automation rules | PARTIAL | builder + storage; execution engine limited to item-recovered sync |
| Scheduled QR lifecycle | PARTIAL | field + display; cron executor not running |
| Accessibility preferences | WORKING | large text, contrast, reduced motion, persisted |
| Platform status page (public) | WORKING | honest degraded state on maintenance |

## Acceptance tests (Section 23) — verified 25 Nov

- T1 Registration + login: PASS (browser)
- T2 Multi-QR creation: PASS (API + UI)
- T3 Independent QR customization: PASS (versions increment per QR)
- T4 Public scan shows approved info only: PASS (browser)
- T5 Hidden data absent from API response: PASS (asserted in test: private name never in payload)
- T6 Pause stops revealing: PASS
- T7 Revoke invalidates token permanently: PASS
- T8 Found report → owner notification: PASS
- T9 Secure communication without contact disclosure: PASS
- T10 Family permissions: PASS (per-member matrix, guardian consent)
- T11 Emergency page shows selected info: PASS
- T12 Unauthenticated admin access blocked: PASS (401 on all admin APIs)
- T13 Order Manager cannot access Super Admin functions: PASS (staff API 403)
- T14 Admin cannot read private medical/family data: PASS (admin QR/customer selects exclude private fields)
- T15 40 additional features: see table above (core set working; remainder PARTIAL with documented scope)
- T16 Production integrity: lint clean, all routes compile, migrations applied
