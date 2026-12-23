---
kind: fe-area
area: landing
routes: ["/"]
backend_areas: []
exemplar: frontend/src/features/landing/containers/landing.container.tsx
target: "features/landing under layouts/public-layout"
owner: frontend
status: as-built
updated: 2026-12-19
---

## Owns

The live preview uses the shared AnswerOption and AnswerFeedbackBanner. Changing a selection updates the verdict locally.

Light Cyan frames 01.01–03 cover the public home page. The desktop example appears beside the introduction. Smaller screens go directly to the role cards. The join form near the footer opens and receives focus at /#join.

## Layout

- Route `LandingPage` in `frontend/src/features/landing/lazy.ts` uses `PublicLayout`.
- `frontend/src/features/landing/containers/landing.container.tsx` reads the session and handles navigation for join and browse.
- Named views under `frontend/src/features/landing/views/` use semantic tokens and copy from `frontend/src/features/landing/configurations/messages.const.ts`.

## Data and state

The catalogue calls useSubjects with discover enabled and quizzesApi.list for three public practice quizzes. Smaller screens show two entries. Counts and scores come from the API. The question preview and browse form use local state. Submitting a search passes the query string to the container. The join ticket passes a room code. Neither preview starts a live session.

## Routes and access

`/` is public. Signed-in visitors can create a quiz directly. Guests register with a return URL pointing to quiz creation.

## Hazards

The main action leads guests to registration and signed-in users to home. The subject cards link to the subject slug. The separate creation link preserves the registration return URL.

## V2 target

Views use named exports and semantic colours with no Tailwind baseline exceptions.

## Read next

- [Frontend design system](../../architecture/frontend-design-system.md)
- [App shell area](app-shell.md)
