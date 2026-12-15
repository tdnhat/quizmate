---
kind: area
area: quiz-sessions
route_prefix: api/quiz-sessions
style: cqrs
test_project: backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj
exemplar: backend/QuizMate.Application/QuizSessions/Commands/QuizSessions/QuizSessionCommandService.cs
owner: backend team
status: current
updated: 2026-12-10
---

## Owns

Live classroom quiz sessions: creating sessions from published quizzes, join codes, participant join/leave, host question progression, answer submission/scoring, session results, and abandonment cleanup (`QuizSessionController`).

## Layout and features

- **Domain (`backend/QuizMate.Domain/QuizSessions/`):** `QuizSession` (+ `QuizSession.Partial.cs`), `QuizSessionParticipant` (+ `QuizSessionParticipant.Partial.cs`), `QuizSessionAnswer`, and repositories (`IQuizSessionRepository`, `IQuizSessionParticipantRepository`).
- **Application (`backend/QuizMate.Application/QuizSessions/`):** `QuizSessions` commands/queries (session lifecycle and host/participant reads), `QuizSessionReports` queries (host report), `SessionParticipants` commands (join, leave, answer), `LiveQuestionMapper`, `QuizSessionLifetime`, `IQuizSessionResultsProvider`, `IQuizSessionRealtimePusher`, and `CleanAbandonedQuizSessionsJob`.
- **Contracts:** `backend/QuizMate.Contracts/QuizSessions/{Requests,Responses}/`.

## Persistence

Tables: `QuizSessions`, `QuizSessionParticipants`, `QuizSessionAnswers`.

- **Version pinning:** `QuizSession.PublishedId` pins the immutable `PublishedCopy` captured at session creation. Composite FKs on `QuizSessionAnswer` (`(QuizSessionId, QuizId)` -> `(Id, PublishedId)`, `(QuestionId, QuizId)`, `(AnswerId, QuestionId)`) ensure answers match the pinned copy.
- **Concurrency & uniqueness:** `QuizSession` uses `xmin` row version; `ux_quiz_sessions_join_code` guards join codes; `ux_quiz_session_answers_quiz_session_id_participant_id_question_id` (truncated to 63 chars by PostgreSQL) prevents duplicate answers (`409 Conflict`).
- **Answer submission:** Within `IUnitOfWork.ExecuteTransactionAsync`, the repository takes a shared lock on the session row before checking its state and current question. Session updates wait for accepted answers to commit, and concurrent answer submissions can share the lock. Score updates are pushed after commit.
- **Host report:** Uses the pinned publication for question and answer text. PostgreSQL groups submissions for opened questions and counts players who answered each opened question, excluding the host from both totals.

## Jobs and realtime

- `IQuizSessionRealtimePusher` (`backend/QuizMate.Application/QuizSessions/Realtime/QuizSessionRealtimePusher.cs`) broadcasts `QuizSessionParticipantJoined`, `QuizSessionParticipantLeft`, `QuizSessionStarted`, `QuizSessionQuestionStarted`, `QuizSessionQuestionCompleted`, `QuizSessionScoreUpdated`, `QuizSessionCompleted`, and `QuizSessionEnded` after commit. Each push reads one Redis set, the connections subscribed to the session's hub (host and joined participants), with no database query.
- `CleanAbandonedQuizSessionsJob` runs on a recurring Hangfire schedule (`QuizSessionLifetime.CleanupIntervalMinutes`) registered in `Bootstrapper`.

## Permissions

`by-join-code/{joinCode}` and `{id}/guest-tokens` are `[AllowAnonymous]`. Participant-capable endpoints (`GET {id}`, `GET {id}/results`, `POST {id}/join`, `POST {id}/answers`) accept `AuthPolicies.UserOrGuestSession` (registered JWT or session-scoped guest JWT), and Application services restrict guest callers to their token's `GuestSessionId`. Host-only controls (`start`, `advance-question`, `end`, `close`, `report`) require a registered user (`[Authorize]`) and verify `session.IsHost(currentUser.Id)`. Joining requires a valid, owned `Ws-Connection-Id` header or connection state.

## Run and test

- Integration suite: `backend/QuizMate.IntegrationTests/Tests/QuizSessionTests.cs` (`dotnet test backend/QuizMate.IntegrationTests --filter QuizSessionTests`).

## Hazards

- `end` rejects already completed sessions (`409 Conflict`) and broadcasts standings; `close` is idempotent for completed sessions.
- `QuizSessionParticipant` is its own aggregate root so joining/answering touches one participant row rather than loading the entire session roster.
- `IQuizSessionResultsProvider` is shared by REST reads and `QuizSessionRealtimePusher`.
- Answering and the answer key load one published question, never the whole publication. Question order is `Index`, then `Id`, everywhere (`QuizSession.CurrentQuestion`, `FindPublishedQuestionAtAsync`, `GetQuestionPositionAsync`, `FindLiveAsync`); keep them in step.
- The multiple-choice answer payload format lives in `SubmittedAnswerPayload` (`backend/QuizMate.Domain/Quizzes/Grading/`), shared by the grader and the report.

## Read next

- [Realtime push pattern](../patterns/realtime-push.md)
- [Transaction boundary pattern](../patterns/transaction-boundary.md)
- [WebSockets area](websockets.md)
