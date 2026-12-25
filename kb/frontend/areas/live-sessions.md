---
kind: fe-area
area: live-sessions
routes: ["/library/host", "/quizzes/:quizId/host", "/quiz-sessions/:sessionId/host", "/join/:joinCode", "/quizzes/participate/:sessionId", "/quiz-sessions/:sessionId/report"]
backend_areas: [quiz-sessions, websockets]
exemplar: frontend/src/features/live-sessions/host-session.page.tsx
target: "features/live-sessions"
owner: frontend
status: as-built
updated: 2026-12-25
---

## Owns

Realtime classroom sessions using SignalR (`shared/realtime/realtime-client.ts`): host quiz picker, configuration, live control room, guest/authenticated join via `Mã tham gia`, participant stage, and post-session report.

## Key files

- `frontend/src/features/live-sessions/live.api.ts` — session creation, lookup by join code, host controls and reports. Synchronizes the active question through join or host-subscription when the connection, status or question changes. Combines report counts with results for rankings.
- `frontend/src/features/live-sessions/host-picker.page.tsx` and `host-config.page.tsx` — select quiz and configure session rules.
- `frontend/src/features/live-sessions/host-session.page.tsx` — host lobby and live control room.
- `frontend/src/features/live-sessions/join-session.page.tsx` and `participate-session.page.tsx` — participant join and play flows (guests allowed).
- `frontend/src/features/live-sessions/session-report.page.tsx` — final rankings and summary report.
