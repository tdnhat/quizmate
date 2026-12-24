---
kind: fe-area
area: arcade
routes: ["/arcade", "/arcade/treasure-island", "/arcade/topics/:topicId", "/arcade/sessions/:sessionId", "/arcade/sessions/:sessionId/summary", "/arcade/history", "/__arcade", "/__arcade/classic"]
backend_areas: [arcade]
exemplar: frontend/src/features/arcade/containers/arcade-session.container.tsx
target: "features/arcade"
owner: frontend
status: as-built
updated: 2026-12-21
---

## Owns

Student catalogue, topics, four practice boards, summaries, history and QuizMate games. Solo grading and teacher authoring are outside Arcade.

## Flag and routes

`RequireRole` and `RequireDevelopmentMode` guard Student routes. Navigation, settings and links share `useDevelopmentMode`. Only DEV allows account overrides. Production uses VITE_ARCADE_PRACTICE alone (default off). Rebuild with the flag off to hide access without deleting campaign saves. Student Home links a matching weak topic with challenges or resumes its active session. No match leaves ordinary practice available. Disabled links redirect to `/settings`. The API requires Student. Sessions and Treasure Island use `FocusLayout`, others `AppLayout`. Campaign saves use GET/PUT `/api/arcade/treasure-island`. DEV [Treasure Island](../../../docs/arcade/treasure-island.md) uses localStorage and [Classic](../../../docs/arcade/classic-prototype.md) uses fixtures. Neither affects practice history.

## Game library and checkpoint recovery

`views/treasure-cover.view.tsx` reads the Student cloud save with `useTreasureProgress`. Topic failures leave the game link available. The cover shows only server progress. Conflicting saves show island, solved count and rewards before selection. The writer in `games/treasure-island/cloud.ts` serializes writes and stops on conflict. Keep account saves separate from guest saves.

The first two campaign maps use `beach.json` and `forest.json`. Level 1 tracks solved sites in any order. Level 2 opens gates in order. The numeric practice board still uses `level-0.json`.

## Layout

The history list links separately to the session summary and its topic. Selecting a treasure island shows its skill, stars and collected coins before starting or resuming the level.

See `api/arcade.api.ts`, `hooks/arcade.{queries,keys}.ts`, `models/`, `configurations/messages.const.ts`, `containers/` and `lazy.ts`. `views/boards/index.ts` lazy-loads boards sharing `BoardProps`, `BoardFrame`, `AnswerTile` and `AnswerSlot`.

## Session state

`/arcade` filters, then prioritizes unfinished sessions and mistakes. Continue uses `activeSessionId`. The summary uses `correctedPositions` to collapse corrected explanations and shows unresolved mistakes first. Review uses the latest topic `reviewCount`. History keeps the original first-pass score.

- `utils/session-state.ts` derives the current turn from server data: the first turn without feedback. Reload resumes there; when every turn is graded the last feedback stays with Retry mistakes or View summary.
- `utils/view-store.ts` keeps the feedback being viewed in `sessionStorage` (`quizmate.arcade.view.{id}`) and falls back silently when storage is blocked.
- `utils/request-id.ts` gives one `requestId` per position and answer. A network error keeps the selection, rereads the session and resends with the same ID.
- `views/action-bar.context.ts` places actions in the sticky footer or below standalone boards.

## Board behavior

| Board | Input and feedback |
| --- | --- |
| Recall | Fill a selected or free slot. Inline blanks require one `___` per slot. Check each slot. |
| Odd | Choose one item. Distinguish the selected and correct items after Check. |
| Build | Support placement, drag and undo. Evaluate the whole answer because several orders may be valid. |
| Repair | Changing the incorrect step clears the replacement. Only assess the replacement if the step was correct. |

## Hazards

- Send original choice IDs in placement order, never shuffled indexes; positions keep counting through the retry round.
- A `409` means the turn moved on: reread the session instead of retrying blindly.
- After Check the answer slots carry the result and the word bank returns to neutral; result labels always pair an icon with text.
- Opening the summary of an unfinished session redirects to the session.

## Tests

`containers/arcade-session.container.test.tsx`, `containers/arcade-pages.test.tsx`, `views/boards/boards.test.tsx` and the `utils/*.test.ts` files. Visual rows `R41`–`R48` in `tools/redesign/route-coverage.md`.

Pending `treasure-island` turns lazy-load TreasureBoard. Phaser shuffles numeric choices and emits draft IDs. The container submits. Original boards handle fallback and graded turns. See the [import example](../../../docs/arcade/treasure-island-import.json). islandSaveKey isolates DEV per account. Campaign keys remain unchanged. Escape cancels restart. IslandAchievements reads cumulative star bits.

### Odd board instructions

Standalone arithmetic ending in `=`, `= ?` or `= ___` uses single-choice labels. Embedded equations retain odd-one-out instructions.
