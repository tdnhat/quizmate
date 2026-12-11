---
kind: fe-area
area: quiz-sessions
routes: ["/join/:joinCode", "/quizzes/participate/:sessionId", "/quizzes/:quizSlug/host", "/quiz-sessions/:sessionId/report"]
backend_areas: [quiz-sessions, websockets]
exemplar: frontend/src/features/quiz-sessions/containers/participate-session.container.tsx
target: "features/quiz-sessions (host, join, participate, session report) on one realtime client — Frontend V2 plan §5.2, §6"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

Live hosted quizzes: creating a session and running the host screen, joining by code (signed-in users and guests), participating, and the post-session report.

## Layout

- Routes: `HostQuizPage`, `JoinQuizPage`, `ParticipateQuizPage`, `QuizSessionReportPage` in `frontend/src/features/quiz-sessions/lazy.ts`.
- Containers: `frontend/src/features/quiz-sessions/containers/host-session.container.tsx`, `join-session.container.tsx`, `participate-session.container.tsx`, `session-report.container.tsx`. There is **no `views/` folder**: containers render their own markup from `shared/ui` primitives.
- API: `frontend/src/features/quiz-sessions/api/quiz-sessions.api.ts` (`quizSessionsApi`) calls `QuizSession.CreateQuizSession`, `GetSessionById`, `GetSessionByJoinCode`, `CreateGuestSessionToken`, `GetMyHostedSessions`, `GetSessionResults`, `GetSessionReport`, `JoinSession`, `StartSession`, `NextQuestion`, `EndLiveSession`, `CloseSession`, `SubmitAnswer`. Guest calls pass `{ authMode: 'guest', guestSessionId }`; join-code lookup and guest-token creation use `authMode: 'none'`.
- Models: `frontend/src/features/quiz-sessions/models/request/quiz-session.request.ts`, `frontend/src/features/quiz-sessions/models/response/quiz-session.response.ts`.

## Data and state

- Keys: `frontend/src/features/quiz-sessions/hooks/quiz-sessions.keys.ts` (`byJoinCode`, `detail`, `results`, `report`). Queries cover join-code lookup, results fallback and report; the live host and play state is component `useState` driven by pushes.
- Realtime: host and participate call `realtimeClient.connect(token)` (user or guest token) and listen with `useRealtime(WebSocketAction.QuizSession, …)` for codes 100–107 (`ParticipantJoined`, `ParticipantLeft`, `Started`, `QuestionStarted`, `QuestionCompleted`, `ScoreUpdated`, `Completed`, `Ended`). Commands go over REST with the `Ws-Connection-Id` header; the hub only pushes.
- Participate re-joins in `onReconnected`; when the end push (106/107) is missed it loads `GET quiz-sessions/{id}/results` as a fallback.
- Guests: `frontend/src/shared/auth/guest-token-storage.ts` keeps the guest token per session.

## Routes and access

Join and participate are under `PlayLayout` with no guard so guests can play; without a user or stored guest session, participate sends the visitor back to the join page when the join code is known. Host and report sit under `RequireAuth` + `AppLayout`.

## Hazards

- Guest `userId`s are negative; key participants by `participantId`.
- Host and participate keep server data in `useState` rather than the Query cache (plan A.8 rule 4); both containers are over 300 lines. Extract views before adding behaviour.
- Status fields are typed `QuizSessionStatus | string`; do not switch on values the backend does not send.
- `useSessionDetails` and `useCreateSessionMutation` are unused (the host container calls `quizSessionsApi` directly); see `kb/frontend/overlay.json`.
- A failed re-join must surface (A.8 rule 6); never go back to a bare `.catch(() => {})`.

## V2 target

Views split out of the host and participate containers, live state in the Query cache through `setQueryData`, and verification rows for host, join as user and as guest, participate, and report in the verification table (`VERIFICATION.md` in `frontend/`).

## Read next

- [Realtime subscription pattern](../patterns/realtime-subscription.md)
- [Backend quiz-sessions area](../../areas/quiz-sessions.md)
- [Backend realtime push pattern](../../patterns/realtime-push.md)
