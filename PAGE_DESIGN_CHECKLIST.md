# PAGE_DESIGN_CHECKLIST.md

## Marketing (`/`)
- [x] Floating nav — transparent → glass pill on scroll, active-section highlight, mobile Sheet
- [x] Hero split: eyebrow chip, gradient headline, dual CTA, trust line + chips, CSS-3D scene with real demo QR
- [x] Product ecosystem — live DB products, ₹ en-IN, category chips, editorial variation, cart + checkout dialog
- [x] How It Works — sticky 6-step scroll story (mobile fallback)
- [x] Lost & Found — narrative + auto-cycling demo + "Try the live demo" → real scan
- [x] Privacy demo — interactive toggles, presets with explanations, live finder preview, server-enforcement note
- [x] Family safety — distinct profile cards, connector diagram, permission groups
- [x] Trust & security — dark section, honest disclaimer
- [x] FAQ accordion + support form (visitor tickets)
- [x] Final CTA + footer (sticky-bottom, natural push, admin access link)

## Customer dashboard
- [x] Shell: top bar (search, bell + unread badge, user menu), collapsible sidebar (6 groups), mobile Sheet
- [x] Overview: greeting, 4 metric cards, quick actions, recent scans/notifications/cases — real data
- [x] QR identities: filters, search, sort, bulk bar, create wizard, per-card actions with confirmations
- [x] QR detail: 8 tabs incl. privacy field switches, versions restore, downloads
- [x] Items (lifecycle + warranty + maintenance), Collections, Family, Emergency profiles
- [x] Scans (+chart), Lost & Found, Recovery cases, Case detail (messages, handover), Messages inbox
- [x] Notifications center, Privacy center (exposure + export + delete), Security center (sessions + password), Settings (a11y + prefs), Orders, Support, Insights (charts + developer tools + import)
- [x] Loading skeletons, empty states, error retry states throughout

## Public scan (`/?scan=`)
- [x] Verified-domain chip, Exit control, ≤300ms content
- [x] Lost-item state: thank-you headline, approved fields, report form (photo ≤200KB), secure message
- [x] Emergency state: huge name, instructions, amber medical alert, guardian buttons (tel: only when dialable), EN/HI
- [x] PAUSED / REVOKED / NOT_FOUND states; retry on network error; theme + accent applied

## Admin (`/?view=admin`)
- [x] Login: split night panel, MFA step, lockout messaging, forgot-password dialog, no registration
- [x] Shell: dark sidebar (Monitor/Operate/Govern), role-aware nav, logout
- [x] Overview (metrics + chart + audit-chain chip), Customers, QR identities (operational only), Products, Orders (stepper + payment actions + 403 honesty), Payments, Support, Security (events + abuse), Staff (matrix + provisioning), Audit logs (chain + filters), Analytics, Settings (maintenance mode warning)
- [x] Skeletons, empty states, permission-denied states, confirm dialogs with reason capture

## Cross-cutting
- [x] Sticky footer behaviour verified (push on long pages)
- [x] Mobile 390px: no horizontal overflow anywhere (home, scan, dashboard)
- [x] Reduced-motion + a11y preferences functional
- [x] No console errors
