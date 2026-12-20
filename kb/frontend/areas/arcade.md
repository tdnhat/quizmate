---
kind: fe-area
area: arcade
routes: ["/arcade", "/arcade/treasure-island", "/arcade/topics/:topicId", "/arcade/sessions/:sessionId", "/arcade/sessions/:sessionId/summary", "/arcade/history", "/__arcade", "/__arcade/classic"]
backend_areas: [arcade]
exemplar: frontend/src/features/arcade/containers/arcade-session.container.tsx
target: "features/arcade"
owner: frontend
status: as-built
updated: 2026-12-15
---

## Owns

Topic practice for students: the topic catalogue, topic overview, the practice session with four game boards, the summary and the practice history. Product and route notes live in `docs/arcade/15-arcade-frontend.md`. QuizMate publishes standalone games here. Solo Quiz has no Arcade selector or game grading. Teacher-configured games are planned for a later release.

## Flag and routes

Student routes use `RequireRole` and `RequireDevelopmentMode`. Settings, navigation and direct links share `useDevelopmentMode`. The per-account browser choice overrides the `VITE_ARCADE_PRACTICE` default. Disabled links redirect students to `/settings`. API access still requires the Student role. The session page and Treasure Island use `FocusLayout`; the others use `AppLayout`. `/__arcade` lazy-loads [Treasure Island](../../../docs/arcade/18-treasure-island.md) in development. The Phaser world lives in `games/treasure-island`, with a React menu and HUD. The Student campaign saves progress through GET and PUT /api/arcade/treasure-island. The development prototype uses localStorage. Both are independent of practice history. `/__arcade/classic` is a dev-only prototype on in-tab fixtures (`pages/prototype/arcade-prototype.page.tsx`) and never calls the API.

## Game library and checkpoint recovery

`views/treasure-cover.view.tsx` reads the Student cloud save with `useTreasureProgress`. Topic failures leave the game link available. The cover shows only server progress. The game reads the latest version on entry and asks the player which save to keep if the browser and server disagree. The writer in `games/treasure-island/cloud.ts` serializes writes and stops on conflict. Keep account saves separate from guest saves.

The first two campaign maps use `beach.json` and `forest.json`. Level 1 tracks solved sites in any order. Level 2 opens gates in order. The numeric practice board still uses `level-0.json`.

## Layout

`api/arcade.api.ts`, `hooks/arcade.queries.ts` and `hooks/arcade.keys.ts`, request and response models under `models/`, copy in `configurations/messages.const.ts`, page containers in `containers/`, and route components in `lazy.ts`. Boards live in `views/boards/` and are lazy-loaded by game from `views/boards/index.ts`; each takes `BoardProps` and shares `BoardFrame`, `AnswerTile` and `AnswerSlot` from `board-parts.tsx`.

## Session state

The topic grid at `/arcade` applies filters before prioritizing unfinished sessions, then topics with mistakes. Each Continue link uses that topic's `activeSessionId`. The summary uses `correctedPositions` to collapse corrected explanations and shows unresolved mistakes first. The review action uses the current topic's `reviewCount`, which can change after a session finishes. History keeps the original first-pass score. See [frontend flow](../../../docs/arcade/15-arcade-frontend.md).

- `utils/session-state.ts` derives the current turn from server data: the first turn without feedback. Reload resumes there; when every turn is graded the last feedback stays with Retry mistakes or View summary.
- `utils/view-store.ts` keeps the feedback being viewed in `sessionStorage` (`quizmate.arcade.view.{id}`) and falls back silently when storage is blocked.
- `utils/request-id.ts` gives one `requestId` per position and answer. A network error keeps the selection, rereads the session and resends with the same ID.
- Session actions move into the sticky bottom bar through `views/action-bar.context.ts`; a board rendered alone, as in tests, shows its actions below itself.

## Hazards

- Send original choice IDs in placement order, never shuffled indexes; positions keep counting through the retry round.
- A `409` means the turn moved on: reread the session instead of retrying blindly.
- After Check the answer slots carry the result and the word bank returns to neutral; result labels always pair an icon with text.
- Opening the summary of an unfinished session redirects to the session.

## Tests

`containers/arcade-session.container.test.tsx`, `containers/arcade-pages.test.tsx`, `views/boards/boards.test.tsx` and the `utils/*.test.ts` files. Visual rows `R41`–`R48` in `tools/redesign/route-coverage.md`.

For pending turns with scene `treasure-island`, the session lazy-loads TreasureBoard. The Phaser beach accepts shuffled numeric choices and emits draft IDs only. Submit through the existing container. The original board handles fallback and graded turns. See the [import example](../../../docs/arcade/treasure-island-import.json). The dev campaign save is independent.

### Odd board instructions
Only standalone numeric calculations ending in an equals sign with an optional question mark or underscore blank use single-choice copy. Prompts quoting calculations inside text retain odd-one-out instructions. Scoring and challenge revisions are unchanged.
