---
kind: fe-area
area: arcade
routes: ["/arcade", "/arcade/topics/:topicId", "/arcade/sessions/:sessionId", "/arcade/sessions/:sessionId/summary", "/arcade/history", "/__arcade"]
backend_areas: [arcade]
exemplar: frontend/src/features/arcade/containers/arcade-session.container.tsx
target: "features/arcade"
owner: frontend
status: as-built
updated: 2026-12-15
---

## Owns

Topic practice for students: the topic catalogue, topic overview, the practice session with four game boards, the summary and the practice history. Product and route notes live in `docs/arcade/15-arcade-frontend.md`. The older Solo pilot behind `VITE_ARCADE_PILOT` belongs to [quizzes](quizzes.md), not this area.

## Flag and routes

Routes and the navigation item exist only when the build sets `VITE_ARCADE_PRACTICE=true` (`frontend/src/config/feature-flags.ts`), and sit under `RequireRole role="Student"` in `frontend/src/app/router.tsx`. The session page uses `FocusLayout`; the others use `AppLayout`. `/__arcade` is a dev-only prototype on in-tab fixtures (`pages/prototype/arcade-prototype.page.tsx`) and never calls the API.

## Layout

`api/arcade.api.ts`, `hooks/arcade.queries.ts` and `hooks/arcade.keys.ts`, request and response models under `models/`, copy in `configurations/messages.const.ts`, page containers in `containers/`, and route components in `lazy.ts` exported through `index.ts`. Boards live in `views/boards/` and are lazy-loaded by game from `views/boards/index.ts`; each takes `BoardProps` and shares `BoardFrame`, `AnswerTile` and `AnswerSlot` from `board-parts.tsx`.

## Session state

- `utils/session-state.ts` derives the current turn from server data: the first turn without feedback. Reload resumes there; when every turn is graded the last feedback stays with Retry mistakes or View summary.
- `utils/view-store.ts` keeps the feedback being viewed in `sessionStorage` (`quizmate.arcade.view.{id}`) and falls back silently when storage is blocked.
- `utils/request-id.ts` gives one `requestId` per position and answer. A network error keeps the selection, rereads the session and resends with the same ID.
- Session actions move into the sticky bottom bar through `views/action-bar.context.ts`; a board rendered alone, as in tests, shows its actions below itself.

## Query refresh

Start refreshes the catalogue and selected topic. Check updates feedback in the session cache and marks the catalogue and topic stale for the next visit. Retry reloads only the session. Finish refreshes the session, summary, catalogue, selected topic and both global and topic history. The dev prototype keeps its fixtures, views and practice utilities together under `pages/prototype/`.

## Hazards

- Send original choice IDs in placement order, never shuffled indexes; positions keep counting through the retry round.
- A `409` means the turn moved on: reread the session instead of retrying blindly.
- After Check the answer slots carry the result and the word bank returns to neutral; result labels always pair an icon with text.
- Opening the summary of an unfinished session redirects to the session.

## Tests

`containers/arcade-session.container.test.tsx`, `containers/arcade-pages.test.tsx`, `views/boards/boards.test.tsx` and the `utils/*.test.ts` files. Visual rows `R41`–`R48` in `tools/redesign/route-coverage.md`.
