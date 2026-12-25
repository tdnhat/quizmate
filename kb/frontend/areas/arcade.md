---
kind: fe-area
area: arcade
routes: ["/arcade", "/arcade/treasure-island", "/arcade/topics/:topicId", "/arcade/sessions/:sessionId", "/arcade/sessions/:sessionId/summary", "/arcade/history"]
backend_areas: [arcade]
exemplar: frontend/src/features/arcade/arcade-session.page.tsx
target: "features/arcade"
owner: frontend
status: as-built
updated: 2026-12-25
---

## Owns

Ocean Dark Web-Game lobby, topic progression, interactive mini-game session, summary, history, and Treasure Island cloud-saved map.

## Key files

- `frontend/src/features/arcade/arcade-adapter.ts` — typed API hooks for topics, sessions, summaries, history, and Treasure Island saves.
- `frontend/src/features/arcade/arcade-home.page.tsx` — mini-game lobby.
- `frontend/src/features/arcade/arcade-topic.page.tsx` — topic selection and active session resume.
- `frontend/src/features/arcade/arcade-session.page.tsx` — server-graded turns, resume and mistake retry.
- `frontend/src/features/arcade/arcade-summary.page.tsx` — first-pass and corrected counts from the finished session.
- `frontend/src/features/arcade/arcade-history.page.tsx` — completed run history.
- `frontend/src/features/arcade/treasure-island.page.tsx` — Treasure Island map with five selectable levels, a puzzle preview, versioned checkpoints and earned stars. Puzzle rules live in `island-puzzles.ts`.

## Notes

Arcade gameplay stages apply the `.arcade-stage` Ocean Dark surface override while the rest of QuizMate uses the Light Cyan notebook grid.
