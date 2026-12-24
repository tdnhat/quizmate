---
kind: fe-area
area: quiz-sessions
routes: ["/join/:joinCode", "/quizzes/participate/:sessionId", "/quizzes/:quizId/host", "/quiz-sessions/:sessionId/report"]
backend_areas: [quiz-sessions, websockets]
exemplar: frontend/src/features/quiz-sessions/containers/participate-session.container.tsx
target: "features/quiz-sessions (host, join, participate, session report) on one realtime client"
owner: frontend
status: as-built
updated: 2026-12-21
---

## Owns

The Live host lobby groups the join code, QR and copy controls alongside participant names. During play the host can expand the QR panel and see choice text without a correctness key. Below 64rem, choices stack and selecting a single-choice or true/false answer submits it immediately. Other formats retain explicit submission. The countdown displays minutes and seconds. The report links back to history and the Live picker.

Live hosted quizzes: creating a session and running the host screen, joining by code (signed-in users and guests), participating, and the post-session report.

## Layout

Host setup shows the chosen quiz before submission. Teachers and admins can link a managed class. Creation runs on confirmation and replaces the setup URL with the room URL. The report calculates overall accuracy from correct answers divided by all reported responses including unanswered ones.

- Routes: `HostQuizPage`, `JoinQuizPage`, `ParticipateQuizPage`, `QuizSessionReportPage` in `frontend/src/features/quiz-sessions/lazy.ts`.
- Containers: `frontend/src/features/quiz-sessions/containers/host-session.container.tsx`, `join-session.container.tsx`, `participate-session.container.tsx`, `session-report.container.tsx`. Host and participate only lay out: their live state lives in `hooks/use-host-session.ts` and `hooks/use-participate-session.ts`.
- Views: `frontend/src/features/quiz-sessions/views/` holds the host cards (`host-join-card`, `host-question-card`, `host-participants`, `host-lobby-actions`), the play cards (`participate-question-card`, `answer-feedback`, `live-final-standings`), and the shared `question-countdown`, `answer-key` and report views.
- API: `frontend/src/features/quiz-sessions/api/quiz-sessions.api.ts` (`quizSessionsApi`) calls `QuizSession.CreateQuizSession`, `GetSessionById`, `GetSessionByJoinCode`, `CreateGuestSessionToken`, `GetMyHostedSessions`, `GetSessionResults`, `GetSessionReport`, `JoinSession`, `StartSession`, `NextQuestion`, `EndLiveSession`, `CloseSession`, `SubmitAnswer`. Guest calls pass `{ authMode: 'guest', guestSessionId }`; join-code lookup and guest-token creation use `authMode: 'none'`.
- Models: `frontend/src/features/quiz-sessions/models/request/quiz-session.request.ts`, `frontend/src/features/quiz-sessions/models/response/quiz-session.response.ts`.

## Data and state

- Player rank excludes the host and sorts by score descending, join time then participant ID. Hide rank until the roster is available.
- Keys: `frontend/src/features/quiz-sessions/hooks/quiz-sessions.keys.ts` (`byJoinCode`, `results`, `answerKey`, `report`). Report access precedes standings. HTTP 403 redirects to the forbidden page without retry. The live host and play state is `useState` in the two session hooks, built from pushes: it is a projection of events, not a server read, so it stays out of the Query cache.
- Participant list updates (join, leave, score) go through `frontend/src/features/quiz-sessions/utils/live-participants.utility.ts`.
- Realtime: host and participate call `realtimeClient.connect(token)` (user or guest token) and listen with `useRealtime(WebSocketAction.QuizSession, …)` for codes 100–107 (`ParticipantJoined`, `ParticipantLeft`, `Started`, `QuestionStarted`, `QuestionCompleted`, `ScoreUpdated`, `Completed`, `Ended`). Commands go over REST with the `Ws-Connection-Id` header; the hub only pushes.
- Participate re-joins in `onReconnected` and applies the join response, so a question opened while the connection was down shows up. `QuizSessionCompleted` carries the standings in `results`; after `QuizSessionEnded` (no standings) or a missed end push it loads `GET quiz-sessions/{id}/results`.
- The host reads the question count from `QuizSessionDetailsResponse.questionCount` (the publication), never from the quiz draft. `useHostSession` guards duplicate `QuizSessionQuestionStarted` pushes by `questionId` so `answeredIds` is not reset.
- Guests: `frontend/src/shared/auth/guest-token-storage.ts` keeps the guest token per session.

## Routes and access

Join and participate are under `PlayLayout` with no guard so guests can play; without a user or stored guest session, participate sends the visitor back to the join page when the join code is known. Hosting requires authentication under host `PlayLayout`. Reports use the authenticated branch of `AppLayout`.

## Hazards

- Guest `userId`s are negative; key participants by `participantId`.
- New live behaviour goes in the session hooks and new markup in `views/`; keep the containers to layout. `host-session.container.test.tsx` and `participate-session.container.test.tsx` drive them with `realtimeClient.dispatchEnvelope`.
- Status fields are typed `QuizSessionStatus | string`; do not switch on values the backend does not send.
- A failed re-join must surface (A.8 rule 6); never go back to a bare `.catch(() => {})`.

## V2 target

Use the [acceptance checklist](../../../docs/verification.md) for host, signed-in and guest join, participation and reporting.

## Read next

- [Realtime subscription pattern](../patterns/realtime-subscription.md)
- [Backend quiz-sessions area](../../areas/quiz-sessions.md)
- [Backend realtime push pattern](../../patterns/realtime-push.md)
