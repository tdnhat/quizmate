---
kind: fe-area
area: landing
routes: ["/"]
backend_areas: []
exemplar: frontend/src/features/landing/containers/landing.container.tsx
target: "features/landing under layouts/public-layout; tokenise without visual change — Frontend V2 plan §3.3, §14 DoD 1"
owner: frontend
status: as-built
updated: 2026-12-12
---

## Owns

The public marketing page: navbar, hero (with a live-session preview), features, call to action, footer.

## Layout

- Route: `LandingPage` in `frontend/src/features/landing/lazy.ts`, rendered under `PublicLayout`.
- Container: `frontend/src/features/landing/containers/landing.container.tsx` renders the sections directly without animation (`framer-motion` is no longer used).
- Sections: `frontend/src/features/landing/components/` (`NavbarSection.tsx`, `HeroSection.tsx`, `LiveSessionPreview.tsx`, `FeaturesSection.tsx`, `CTASection.tsx`, `FooterSection.tsx`).
- Static data: `frontend/src/features/landing/configurations/messages.const.ts` (copy for the hero preview).

## Data and state

No API calls, no queries, no realtime. Links are hardcoded paths (`/register`, `/#features`) rather than `APP_ROUTES`; several footer links are `#` placeholders.

## Routes and access

`/` is public and has no guard; a signed-in visitor still sees the marketing page.

## Hazards

- **Raw palette classes.** This is the only feature still using `cyan-*`/`gray-*`/`slate-*` classes (`paletteClasses` in `kb/frontend/areas.json`). `frontend/scripts/check-tailwind.mjs` tolerates the existing ones as a recorded exception (an excluded prefix, replaced in Phase 11 by a shrink-only per-file baseline). Do not add more; tokenise only with identical pixels.
- It still uses the older `components/` folder and default exports instead of `views/` and named exports; keep that until the section is rewritten.
- Copy is marketing copy kept in the components, not in `messages.const.ts`; do not reword during a refactor.

## V2 target

Move the colours to semantic tokens without a visual change and drop the Tailwind exception (plan §14 DoD 1, §13.1).

## Read next

- [Frontend design system](../../architecture/frontend-design-system.md)
- [App shell area](app-shell.md)
