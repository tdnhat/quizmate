# Reference implementation: Quiz Leaderboard and Quiz Reviews

QuizMate uses two complementary reference features:

- **[Quiz Leaderboard](#quiz-leaderboard-crossing-the-transaction-boundary)** is the reference implementation for features that cross the database transaction boundary using a domain event, a transaction-aware Hangfire background job, Redis, and realtime SignalR updates.
- **[Quiz Reviews](#quiz-reviews-plain-crud-and-projections)** is the reference implementation for plain CRUD, invariants, ownership checks, SQL projections, and unique-index conflict handling inside one database transaction.

---

## Quiz Leaderboard (crossing the transaction boundary)

Each quiz has a leaderboard of every user's best solo result, updated live while players submit. `Results` in PostgreSQL is the source of truth; Redis holds a rebuildable sorted-set cache ([ADR 0005](../adr/0005-derived-values-and-rebuildable-caches.md)).

### Routes

All routes require a signed-in user (`[Authorize]`). Quiz visibility follows [ADR 0003](../adr/0003-quiz-visibility-and-read-contracts.md): public quizzes are readable by any signed-in user, and private quizzes return `404` to everyone except the owner and admins.

| Method and route | Who | Success | Failures |
| --- | --- | --- | --- |
| `GET /api/quizzes/{quizId}/leaderboard?top=10` | Signed-in user who can read the quiz | `200 QuizLeaderboardResponse` (`Entries`, `CurrentUserRank`, `CurrentUserEntry`, `TotalRankedUsers`) | `400` (`top` outside 1–100), `401`, `404` |
| `POST /api/quizzes/{quizId}/leaderboard/subscription` | Signed-in user who can read the quiz, with an owned `Ws-Connection-Id` | `204 NoContent` | `400` missing/unowned connection, `401`, `404`, `409` closed connection |
| `DELETE /api/quizzes/{quizId}/leaderboard/subscription` | Signed-in user with an owned `Ws-Connection-Id` | `204 NoContent` | `400` missing/unowned connection, `401` |

### End-to-end flow

1. **Domain & Event.** [Result.Submit](../../backend/QuizMate.Domain/Results/Entities/Result.Partial.cs) grades the attempt and raises `ResultSubmittedDomainEvent(QuizId, UserId)` (`QuizMate.Domain/Results/DomainEvents/ResultSubmittedDomainEvent.cs`), carrying IDs only.
2. **Transaction & Deferred Enqueue.** `ResultCommandService.SubmitAsync` calls `IUnitOfWork.SaveChangesAsync`. `UnitOfWorkBase` detects the domain event, runs the save in a retry-safe transaction, and dispatches `ResultSubmittedDomainEventHandler`. The handler calls `IBackgroundJobManager.Enqueue<UpdateQuizLeaderboardJob>(...)`. Because a `DbTransaction` is active, `BackgroundJobManager` schedules the job with `DateTimeOffset.MaxValue`. On commit, `TransactionalJobFlushInterceptor` moves it to `EnqueuedState`; on rollback, it moves it to `DeletedState`.
3. **Background Job & Ranking.** [UpdateQuizLeaderboardJob](../../backend/QuizMate.Application/Leaderboards/Jobs/UpdateQuizLeaderboardJob.cs) loads the user's best result via pure LINQ in `IResultRepository.GetBestAsync`, packs accuracy ratio and tie-break time into one `double` via [LeaderboardRanking](../../backend/QuizMate.Application/Leaderboards/LeaderboardRanking.cs) (`round(ratio * 10000) * 1e8 + (99_999_999 - TimeTaken)`), and calls `ILeaderboardStore.AddIfBetterAsync` (`ZADD ... GT CH` in [RedisLeaderboardStore](../../backend/QuizMate.Infrastructure/Caching/Service/RedisLeaderboardStore.cs)). If the key is missing, [QuizLeaderboardRebuilder](../../backend/QuizMate.Application/Leaderboards/QuizLeaderboardRebuilder.cs) rebuilds it under `TryAcquireRebuildLockAsync` first.
4. **Realtime Push.** When the top 10 changed, `UpdateQuizLeaderboardJob` hydrates player details via [QuizLeaderboardEntryReader](../../backend/QuizMate.Application/Leaderboards/QuizLeaderboardEntryReader.cs) (which composes `IResultRepository.GetBestQueryByQuiz` with `QuizLeaderboardEntryResponse.GetSelection()`) and calls [QuizLeaderboardRealtimePusher](../../backend/QuizMate.Application/Leaderboards/Realtime/QuizLeaderboardRealtimePusher.cs). The pusher sends `QuizLeaderboardUpdated` (`WebSocketEnum.MessageContentType.QuizLeaderboardUpdated`) on action `"QuizLeaderboardHub"` (`WebSocketEnum.ActionType.QuizLeaderboard`) via `WebSocketServiceExtensions.SendHubMessageAsync`. Push failures are logged and swallowed so they never fail the job; Redis errors rethrow so Hangfire retries.
5. **Read & Cache Rebuild.** [QuizLeaderboardQueryService](../../backend/QuizMate.Application/Leaderboards/Queries/QuizLeaderboards/QuizLeaderboardQueryService.cs) checks quiz visibility via `IQuizPermissionChecker`, delegates missing-key rebuilds to `IQuizLeaderboardRebuilder`, reads top N and the caller's rank from Redis, and hydrates display fields through `IQuizLeaderboardEntryReader`.
6. **Recurring Refresh.** [RebuildQuizLeaderboardsJob](../../backend/QuizMate.Application/Leaderboards/Jobs/RebuildQuizLeaderboardsJob.cs), registered in [Bootstrapper](../../backend/QuizMate.Infrastructure/Hangfire/Bootstrapper.cs) with `[AutomaticRetry(Attempts = 0)]` and `[DisableConcurrentExecution]`, periodically rebuilds recent quizzes atomically through `IQuizLeaderboardRebuilder` (`tempKey` + `RENAME`).

### Tests

- [LeaderboardRankingTests](../../backend/QuizMate.IntegrationTests/Tests/LeaderboardRankingTests.cs): pure unit tests for ratio priority, time tie-breaking, zero-max-score clamping, and adjacent basis-point separation (no Redis required).
- [QuizLeaderboardTests](../../backend/QuizMate.IntegrationTests/Tests/QuizLeaderboardTests.cs): covers happy paths (live job updates, best-score-only retention, tie-breaking, caller rank outside `top`, SignalR push & unsubscribe), resilience (deleted-key rebuild, idempotent double job run, concurrent submissions, recurring rebuild), and failures/validation (rollback deletes job, private quiz `404`/`401`, unowned `Ws-Connection-Id` `400`, failing push does not fail job, failing Redis rethrows for Hangfire retry, invalid `top`).

---

## Quiz Reviews (plain CRUD and projections)

Quiz Reviews remains the reference for plain CRUD endpoints inside one transaction. Derived `Quiz.Rating` is computed in SQL selections from `QuizReviews` rather than stored on `Quiz`.

| Method and route | Who | Success | Failures |
| --- | --- | --- | --- |
| `GET /api/quizzes/{quizId}/reviews?page=&pageSize=` | Anyone who can read the quiz | `200 PagingResult<QuizReviewResponse>`, newest first | `400` paging, `404` quiz |
| `GET /api/quizzes/{quizId}/reviews/{reviewId}` | Anyone who can read the quiz | `200 QuizReviewResponse` | `404` quiz or review |
| `GET /api/quizzes/{quizId}/reviews/summary` | Anyone who can read the quiz | `200 GetQuizReviewSummaryResponse` | `404` quiz |
| `POST /api/quizzes/{quizId}/reviews` | Signed-in user who completed the quiz and does not own it | `201` with the numeric review ID and `Location` | `400`, `401`, `403`, `404`, `409` |
| `PUT /api/quizzes/{quizId}/reviews/{reviewId}` | Author | `200` with the numeric review ID | `400`, `401`, `403`, `404` |
| `DELETE /api/quizzes/{quizId}/reviews/{reviewId}` | Author or admin | `204` | `401`, `403`, `404` |

### Key patterns shown by Quiz Reviews

1. **Controller:** [QuizReviewController](../../backend/QuizMate.Api/Controllers/QuizReviewController.cs) injects only `ICommandDispatcher` and `IQueryDispatcher`, applies class-level `[Authorize]` with `[AllowAnonymous]` on reads, and returns `CreatedAtAction` for `201`.
2. The command service checks `404` (quiz visibility via `IQuizPermissionChecker`), `403` (ownership or completion), and `409` (duplicate review) in order. It changes the entity and commits via `IUnitOfWork.SaveChangesAsync`. Submit and update return the saved review ID. Clients can read the full review through the existing GET endpoint. [QuizReviewCommandService](../../backend/QuizMate.Application/Quizzes/Commands/QuizReviews/QuizReviewCommandService.cs)
3. **Domain entity:** [QuizReview](../../backend/QuizMate.Domain/Quizzes/Entities/QuizReview.cs) + [QuizReview.Partial](../../backend/QuizMate.Domain/Quizzes/Entities/QuizReview.Partial.cs) enforce rating and comment invariants and throw `BadRequestException`.
4. **Concurrency & Indexing:** Unique index `ux_quiz_reviews_quiz_id_author_id` catches concurrent duplicate inserts, mapped by `UnitOfWorkBase` to `409 ConflictException`.
5. **Query service:** [QuizReviewQueryService](../../backend/QuizMate.Application/Quizzes/Queries/QuizReviews/QuizReviewQueryService.cs) checks visibility first via `IQuizPermissionChecker`, orders and aggregates in SQL (`GroupBy`), never injects `IUnitOfWork`, and projects via `GetSelection()`.
6. **Tests:** [QuizReviewTests](../../backend/QuizMate.IntegrationTests/Tests/QuizReviewTests.cs) and [ReferenceLayoutTests](../../backend/QuizMate.ArchitectureTests/ReferenceLayoutTests.cs).
