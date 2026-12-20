---
kind: fe-area
area: landing
routes: ["/"]
backend_areas: []
exemplar: frontend/src/features/landing/containers/landing.container.tsx
target: "features/landing under layouts/public-layout; tokenise without visual change"
owner: frontend
status: as-built
updated: 2026-12-19
---

## Owns

The live preview uses the shared AnswerOption and AnswerFeedbackBanner. Changing a selection updates the verdict locally.

The public home page includes navigation, a join ticket, interactive examples, a quiz creation call to action and the footer.

## Layout

- Route `LandingPage` in `frontend/src/features/landing/lazy.ts` uses `PublicLayout`.
- `frontend/src/features/landing/containers/landing.container.tsx` reads the session and handles navigation for join and browse.
- Six named views under `frontend/src/features/landing/views/` use semantic tokens and copy from `frontend/src/features/landing/configurations/messages.const.ts`.

## Data and state

The question preview and browse form use local state. Submitting a search passes the query string to the container. The join ticket passes a room code. Neither preview starts a live session.

## Routes and access

`/` is public. Signed-in visitors can create a quiz directly. Guests register with a return URL pointing to quiz creation.

## Hazards

Keep the hero's scoped `landing-ink` token overrides in `frontend/src/styles/theme.css` isolated from the join ticket. Check both themes after changes.

## V2 target

Views use named exports and semantic colours with no Tailwind baseline exceptions.

## Read next

- [Frontend design system](../../architecture/frontend-design-system.md)
- [App shell area](app-shell.md)
