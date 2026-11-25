# UI_DESIGN_SYSTEM.md — "Intelligent Minimalism"

## Palette (tokens in globals.css)
- Background #F7F8F6 / secondary #EEF2F1 · Ink #101B2B / soft ink #647185
- Primary teal #12B8A6 (interactive), cyan #45CBE8 (accent), mint #DDF7F0 (chips/tints)
- Dark surfaces: #0D1421 (night), #172235 (night surface)
- Semantic: warn #F5A623, danger #E65B65, good #1FAE82, line #E3E8EA
- Gradients used sparingly: text-gradient (ink→teal→cyan) for hero emphasis only.

## Typography
Geist Sans (loaded locally). Display: `font-display tracking-tight` — hero text-5xl/6xl, section text-3xl/4xl, card text-lg/xl. Body text-base, support text-sm, caption text-xs + `text-muted-foreground`. No excessive letter spacing.

## Surfaces & depth
- `surface-glass` (blur pill nav), `surface-night` (dark sections), `hero-mesh` + `grid-texture` (hero), `card-lift` (hover elevation), `thin-scroll`.
- Cards: rounded-xl, border-line, shadow-sm; hover lifts 4px with teal-tinted border.

## Component conventions
- shadcn/ui (New York) everywhere: Button, Card, Dialog, Sheet, Tabs, Badge, Select, Switch, Accordion, Table, AlertDialog for destructive flows.
- StatusBadge: dot + label (Draft/Awaiting/Active/Paused/Revoked/Expired with semantic tints).
- EmptyState: mint icon chip + title + description + CTA (never blank areas).
- MetricCard: uppercase label, tabular-nums value, icon chip, optional skeleton.
- Buttons: primary teal (white text), outline (border-line), ghost; ≥44px on mobile; arrow icons shift subtly on hover.

## Environments
- Marketing: cinematic (mesh backgrounds, 3D hero, scroll storytelling).
- Dashboard: light, organized, sidebar sections (OVERVIEW/IDENTITY/PEOPLE/ACTIVITY/CONTROL/ACCOUNT), mint active states.
- Admin: enterprise — dark sidebar, compact rows, restrained charts, permission-denied states.
- Scan page: near-blank light canvas, huge type, giant CTAs, zero marketing chrome.

## Accessibility
- Semantic landmarks (header/nav/main/section/footer), aria-labels on icon buttons, skip-link.
- `prefers-reduced-motion` respected + manual `a11y-reduced-motion` class.
- `a11y-large-text` (18px root) and `a11y-high-contrast` preference classes applied to `<html>` and persisted.
- Focus rings via outline-ring token; contrast pairs verified (ink on mint, white on teal).
