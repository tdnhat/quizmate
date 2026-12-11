---
kind: fe-area
area: landing
routes: ["/"]
backend_areas: []
exemplar: frontend/src/pages/LandingPage.tsx
target: "features/landing under layouts/public-layout, no visual change — Frontend V2 plan §3.3"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

The public marketing page: hero, features, testimonials, pricing, call to action, footer.

## Layout

- `frontend/src/pages/LandingPage.tsx`: framer-motion stagger around the sections.
- `frontend/src/features/landing/components/`: `NavbarSection.tsx`, `HeroSection.tsx`, `FeaturesSection.tsx`, `TestimonialsSection.tsx`, `PricingSection.tsx`, `CTASection.tsx`, `FooterSection.tsx`.
- Static data: `frontend/src/types/testimonials.ts`.

## Data and state

No API calls. The app-root providers still fetch categories and quizzes while it renders.

## Routes and access

`/`, public, outside `MainLayout` (its own navbar; no `<Toaster>`).

## Hazards

- The page is the most palette-heavy per line (raw `cyan-*`/`gray-*`); token migration must keep pixels identical.
- Copy is marketing copy; do not change wording in a refactor.

## V2 target

Moves under a public layout with the root toaster; content and look unchanged.

## Read next

- [Frontend design system](../../architecture/frontend-design-system.md)
