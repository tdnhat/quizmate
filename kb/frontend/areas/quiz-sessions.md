---
kind: fe-area
area: quiz-sessions
routes: ["/join/:joinCode", "/quizzes/participate/:sessionId", "/quizzes/:quizSlug/host", "/quiz-sessions/:sessionId/report"]
backend_areas: [quiz-sessions, websockets]
exemplar: frontend/src/services/signalr/hubs/quizSessionHub.ts
target: "features/quiz-sessions (host, join, participate, session report) on one realtime client — Frontend V2 plan §3.3, §5.2"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

Live hosted quizzes: creating a session, the host screen, joining by code (signed-in users and guests), participating, and the post-session report.

## Layout

- API: `frontend/src/features/quizzes/api/sessionApi.ts` (session reads, guest tokens, `postLive` wrapper for join/start/advance/end, answers, hosted list, report).
- Realtime: `frontend/src/services/signalr/hubs/quizSessionHub.ts` wraps `WebSocketHubConnection` and types codes 100–107; `hooks/core/useQuizSessionHub.ts`, `useQuizConnection.ts`, `useQuizEvents.ts`.
- Host: `pages/home/quizzes/HostQuizPage.tsx` → `contexts/HostQuizContext.tsx` (create session, connect, events, actions) → `components/quiz-session/HostQuizContainer.tsx`.
- Join and play: `JoinQuizPage.tsx` (uses `useJoinQuiz` from `hooks/session/useSessionHooks.ts`), `ParticipateQuizPage.tsx` + `hooks/participant/useParticipateQuiz.ts` (609 lines) + `components/participant/*`.
- Guests: `frontend/src/features/quizzes/utils/guestSessionStorage.ts` keeps the guest token per session in `sessionStorage`.
- Report: `QuizSessionReportPage.tsx` + `hooks/session/useSessionReportHooks.ts`.

## Data and state

Mostly component state driven by pushes; `["quiz-sessions", "mine"]` and `["quiz-sessions", id, "report"]` use Query. Changes go over REST with the `Ws-Connection-Id` header; the hub only pushes.

## Routes and access

Join and participate are public (guests); host and report are signed-in. Guest calls pass `Authorization: Bearer <guest token>` explicitly.

## Hazards

- Guest `userId`s are negative; key participants by `participantId`. Payload types lag the backend (`isGuest`, `participantId`, `rank` missing).
- `QuizSessionState` has values the backend never sends (`WaitingToStart`, `Paused`).
- `hooks/deprecated/*`, `hooks/participant/useJoinQuiz.ts` and three more unused components are dead; `useJoinQuiz` exists three times — the live one is in `useSessionHooks.ts`.
- A missed 106/107 push leaves players without results; `GET quiz-sessions/{id}/results` has no caller yet.
- Copy here is largely Vietnamese.

## V2 target

One realtime client per tab, `useRealtime` writing into the Query cache, `RequireAuth` for host routes, and a REST fallback for results.

## Read next

- [Realtime subscription pattern](../patterns/realtime-subscription.md)
- [Backend quiz-sessions area](../../areas/quiz-sessions.md)
- [Backend realtime push pattern](../../patterns/realtime-push.md)
