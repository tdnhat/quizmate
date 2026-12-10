# Quiz Leaderboard plan

Status: planned, not implemented. Last updated: 2026-12-10.

Quiz Leaderboard replaces Quiz Reviews as the reference implementation for features that cross the transaction boundary. Each quiz gets a leaderboard of every user's best solo result, and it updates live while people submit. The feature uses a domain event, a background job, Redis and realtime, and each one has a reason to be there.

## Why this feature

Quiz Reviews stopped being a complete reference when `Quiz.Rating`, `Quiz.Completions` and `Quiz.QuestionCount` stopped being stored. Their domain events, handlers and `LockForUpdateAsync` are gone, and the rating is now computed in the queries. The docs still describe the old flow.

| Part | Why the leaderboard needs it |
| --- | --- |
| Domain event | Results must not know that leaderboards exist. `Result.Submit` raises `ResultSubmittedDomainEvent`, and the leaderboard reacts to it |
| Background job | Redis and SignalR are outside the database transaction. The handler enqueues a job, `BackgroundJobManager` holds it until commit, and `TransactionalJobFlushInterceptor` deletes it on rollback. Hangfire retries the job when Redis fails |
| Redis | A sorted set answers "top N" and "my rank" without scanning results. It is a cache that can be rebuilt, never the source of truth; `Results` in PostgreSQL is |
| Realtime | Clients viewing a leaderboard receive updates through a new `QuizLeaderboard` hub, using the subscription mechanism that `QuizSession` already uses |

The feature follows the rule that the database stores no derived values. The leaderboard is derived from `Results`; its cache lives in Redis, expires, and a job rebuilds it.

## Flow

```
POST /api/results
  Result.Submit raises ResultSubmittedDomainEvent(ResultId, QuizId, UserId)
  SaveChangesAsync: BEGIN; INSERT result; dispatch the event
    ResultSubmittedDomainEventHandler → IBackgroundJobManager.Enqueue<UpdateQuizLeaderboardJob>(quizId, userId)
  COMMIT → the interceptor enqueues the job (a rollback deletes it)

UpdateQuizLeaderboardJob (Hangfire, retried)
  load the user's best result for the quiz from PostgreSQL
  ZADD GT quizmate:leaderboard:{quizId}   (writes only a better score, so a rerun changes nothing)
  when the top N changed, push QuizLeaderboardUpdated to the subscribers

GET /api/quizzes/{quizId}/leaderboard?top=10
  key missing → rebuild from PostgreSQL under a SET NX lock, so concurrent readers do not all rebuild
  return the top N and the current user's rank

RebuildQuizLeaderboardsJob (recurring)
  rebuild the keys of quizzes with recent results: write a temporary key, then RENAME it atomically
```

### Ranking

- Each user counts once, with their best result.
- Compare `Score / MaxScore` first, then the shorter `TimeTaken`. The ratio, not the raw score, keeps results comparable after the quiz's points change.
- The sorted-set score packs both into one `double`: `round(ratio × 10000) × 1e8 + (99_999_999 − TimeTaken)`.
- `LeaderboardRanking` holds this calculation as plain code, so unit tests need no Redis.

## Steps

### 1. Domain

- `Domain/Results/DomainEvents/ResultSubmittedDomainEvent`: a record that carries ids only.
- `Result.Submit` raises it.
- `WebSocketEnum.ActionType.QuizLeaderboard` and `MessageContentType.QuizLeaderboardUpdated`.

### 2. Application

In a new `Application/Leaderboards/` folder:

- `ILeaderboardStore` with `AddIfBetterAsync`, `GetTopAsync`, `GetRankAsync`, `ExistsAsync`, `ReplaceAsync` and `TryAcquireRebuildLockAsync`.
- `LeaderboardRanking`, as described under Ranking.
- `Jobs/UpdateQuizLeaderboardJob` and `Jobs/RebuildQuizLeaderboardsJob`.
- `QuizLeaderboardQueryService`: checks that the quiz is readable ([ADR 0003](adr/0003-quiz-visibility-and-read-contracts.md)), reads Redis, and rebuilds a missing key.
- `QuizLeaderboardSubscriptionCommandService`: subscribes and unsubscribes the `Ws-Connection-Id` connection, as `SessionParticipantCommandService` does for sessions.
- `QuizLeaderboardRealtimePusher`.

`ResultSubmittedDomainEventHandler` goes in `Application/DomainEventHandlers`.

### 3. Infrastructure

- `RedisLeaderboardStore` on `IConnectionMultiplexer`, like `RedisWebSocketConnectionStore`. Keys expire after 7 days, and each write or read extends them.
- `IResultRepository.ListBestByQuizAsync`, to rebuild a whole leaderboard, and `GetBestAsync`, for one user.
- A migration that adds the index `ix_results_quiz_id_app_user_id`.
- Register the recurring job in `Hangfire/Bootstrapper`.

### 4. API

All three routes require a signed-in user.

| Method | Route |
| --- | --- |
| `GET` | `/api/quizzes/{quizId}/leaderboard` |
| `POST` | `/api/quizzes/{quizId}/leaderboard/subscription` |
| `DELETE` | `/api/quizzes/{quizId}/leaderboard/subscription` |

### 5. Integration tests

Follow `BackgroundJobTests` and `QuizSessionTests`.

| Group | Cases |
| --- | --- |
| Happy cases | A submission updates the leaderboard. Only each user's best result counts. At an equal ratio, the faster attempt ranks higher. The current user's rank is correct. A subscriber receives the update |
| Resilience | A deleted Redis key is rebuilt correctly on read. Running the job twice changes nothing. Concurrent submissions by one user keep the highest result |
| Failures | A rolled-back submission enqueues no job. A private quiz answers 404 or 403 as ADR 0003 defines. Subscribing with another user's connection is refused. A failed realtime push does not fail the job; a Redis failure makes the job retry |

### 6. Frontend

An API client, a subscription hook and a leaderboard panel on the quiz detail page. The session's `LeaderboardTable` may be reusable.

### 7. Docs, after the code works

| Document | Change |
| --- | --- |
| [Reference implementation](architecture/reference-implementation.md) | Rewrite around Quiz Leaderboard. Keep Quiz Reviews as the plain CRUD example |
| [Feature development guide](architecture/feature-development-guide.md) | Replace the domain event and handler examples; add sections on jobs, Redis and realtime |
| [Coding conventions](architecture/coding-conventions.md), [project structure](architecture/project-structure.md), [architecture overview](architecture/architecture-overview.md), [foundation and DDD](architecture/foundation-and-ddd.md) | Replace the removed names and flows: `QuizReviewChanged…`, `LockForUpdateAsync`, `IncrementCompletionsAsync`, `GetAverageRatingAsync` |
| [ADR 0004](adr/0004-atomic-answer-and-completion-writes.md) | Mark superseded |
| New ADR 0005 | Derived values are computed in code; caches live in Redis, can be rebuilt, and are never stored as columns |
| [Refactoring guidelines](architecture/refactoring-guidelines.md), [refactor plan](backend-refactor-plan.md), [backend development guide](backend-development.md) | Remove the passages about stored `Completions` and `Rating` |

## Decisions to confirm before coding

- **Delay.** The leaderboard trails a submission by the Hangfire pickup delay, usually under a second. Eventual consistency is acceptable here.
- **Private quizzes.** Only the owner and admins see the leaderboard, matching who can read the quiz.
- **Edited or deleted quizzes.** Scores keep the ratio they had when graded. The keys of deleted quizzes expire, or the rebuild job removes them; quiz deletion needs no domain event yet.
- **Order of work.** Commit the removal of the derived columns before starting this feature.
