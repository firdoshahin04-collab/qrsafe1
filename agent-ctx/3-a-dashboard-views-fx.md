# Task 3-a — FX primitives applied to all 20 customer-dashboard views

Agent: 3-a (customer dashboard views FX pass)
Scope: ONLY `src/components/dashboard/views/*.tsx`. No other files touched. ui.tsx / shell.tsx untouched (done by earlier agent).

## What was applied

Primitives imported from `@/components/shared/reveal` (Reveal, Reveal3D, RevealSide, Stagger, StaggerItem, Tilt3D) and `@/components/shared/app-fx` (FloatingOrbs). Metric grids left to MetricCard (self-animating + self-tilting). Nothing inside Dialog/AlertDialog/DialogContent was wrapped. No `<tr>/<td>` wrapping anywhere (tables live inside dialog content, skipped). PageHeader / greeting headers untouched. Keys moved from Card to the outermost wrapper element in each `.map()` (required by React; data/handlers untouched).

## Files changed + wrapper counts (wrapper sites; per-item wrappers inside maps count as one site)

| File | Wrappers added |
|---|---|
| overview.tsx | 8: Stagger (quick-actions grid, StaggerItem per action) + RevealSide left/right (recent-scans card / notifications+cases column) + Reveal (status breakdown) |
| qrs.tsx | 2: Stagger (QR card grid) + StaggerItem per QR card (`h-full`) |
| qr-detail.tsx | 13 + FloatingOrbs: RevealSide x2 (overview tab cards), Reveal3D x2 (security tab), Reveal3D (scan log), Reveal3D + relative wrapper + FloatingOrbs count=6 (download tab), Reveal3D (IdentityTab), Reveal3D (PublicProfileTab), PrivacyTab: Reveal (summary strip) + Reveal3D per field-group card (delay `0.05*idx`, capped at 6) + Reveal3D (finder actions) + Reveal3D (medical alert), Reveal3D x2 (VersionsTab empty + list) |
| items.tsx | 3: Reveal (maintenance reminders) + Stagger (item grid) + StaggerItem per item |
| family.tsx | 2: Stagger (member grid) + StaggerItem per member |
| orders.tsx | 1: Reveal3D around order list container (cards already self-animate via existing motion.div — deliberately NOT double-wrapped with Stagger) |
| lost-found.tsx | 4: Reveal3D x3 (lost items / found reports / cases panels) + Stagger + StaggerItem per report card (inside reports panel) |
| insights.tsx | 5: Reveal3D x2 (chart panels) + Reveal (dev-tools accordion section) + RevealSide left/right (CSV import / calendar export) |
| emergency.tsx | 2 sites: Stagger (profile grid) + StaggerItem + Tilt3D max=5 per profile card (hero emergency cards) |
| case-detail.tsx | 4: Reveal3D x2 (finder report, case workflow) + RevealSide left/right (messages card / handover+timeline column) |
| collections.tsx | 2: Stagger (collection grid) + StaggerItem per collection |
| messages.tsx | 1: Reveal3D (conversation list card) |
| notifications.tsx | 1: Reveal3D (notification list card) |
| recovery.tsx | 1: Reveal3D (case list card) |
| scans.tsx | 2: Reveal3D (chart panel) + Reveal3D delay 0.05 (timeline card) |
| settings.tsx | 4: Reveal3D x4 with delays 0 / 0.05 / 0.1 / 0.15 (profile, accessibility, appearance, notification prefs form cards) |
| support.tsx | 2: RevealSide left/right (ticket list / thread) |
| privacy.tsx | 3: Reveal3D (public exposure panel) + RevealSide left/right (consent history / retention) |
| security.tsx | 3: Reveal3D (sessions panel) + RevealSide left/right (change password / failed logins+tips) |
| preview-dialog.tsx | 0 — deliberately untouched (see below) |

Total: 19 of 20 files modified; ~62 wrapper sites (plus per-item StaggerItems/Tilt3Ds in maps).

## Deliberately left mostly untouched

- **preview-dialog.tsx** — 100% of its body renders inside `DialogContent` (Radix portal). Strict rule 5 forbids wrapping inside Dialog/Sheet/AlertDialog content, so the "light Reveal touch" option was judged NOT trivially safe and skipped. No changes at all.
- **orders.tsx** — kept the existing per-card `motion.div` mount animation untouched; added only a single Reveal3D around the list container to avoid a double cascade.
- Metric grids in overview / insights / lost-found / recovery — skipped per rule 6 (MetricCard self-animates and self-tilts).
- qrs.tsx CreateQrWizard + all dialogs across views — untouched (rule 5).

## Verification

- `timeout 150 bun run lint` → PASS, zero errors/warnings.
- `bunx tsc --noEmit` → zero errors in `src/components/dashboard/views/**` (remaining project errors are pre-existing in api routes / lib / examples, untouched by this task).
- No dev server run, no build run, no files outside `src/components/dashboard/views/` modified.
