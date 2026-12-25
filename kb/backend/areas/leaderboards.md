---
kind: area
area: leaderboards
route_prefix: api/quizzes/{quizId:int}/leaderboard
style: cqrs
test_project: backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj
exemplar: backend/QuizMate.Application/Leaderboards/Jobs/UpdateQuizLeaderboardJob.cs
owner: backend team
status: current
updated: 2026-12-10
---

## Owns

Per-quiz best-score leaderboards backed by PostgreSQL `Results` as source of truth and Redis sorted sets as a rebuildable cache, plus live leaderboard SignalR subscriptions (`QuizLeaderboardController`).

## Layout and features

- **Application (`backend/QuizMate.Application/Leaderboards/`):**
  - `Queries/QuizLeaderboards/` (`QuizLeaderboardQueryService`) and `Commands/QuizLeaderboards/` (`QuizLeaderboardSubscriptionCommandService`).
  - Shared public components for Hangfire jobs: `ILeaderboardStore`, `IQuizLeaderboardManager`, `IQuizLeaderboardEntryProvider`, `LeaderboardRanking`, `QuizLeaderboardDefaults`, `IQuizLeaderboardRealtimePusher`.
  - Jobs: `UpdateQuizLeaderboardJob` and `RebuildQuizLeaderboardsJob`.
- **Infrastructure:** `RedisLeaderboardStore` (`backend/QuizMate.Infrastructure/Caching/Service/RedisLeaderboardStore.cs`).
- **Contracts:** `backend/QuizMate.Contracts/Leaderboards/{Requests,Responses}/` (`GetQuizLeaderboardRequest`, `QuizLeaderboardResponse`, `QuizLeaderboardEntryResponse`).

## Persistence

No dedicated SQL tables; derived from `Results` via `IResultRepository` ([ADR 0005](../../../docs/adr/0005-derived-values-and-rebuildable-caches.md)).

- `LeaderboardRanking.ToRankedEntries` assigns 1-based ranks to hydrated entries in Redis order (shared by the query service and `QuizLeaderboardEntryProvider`).
- `LeaderboardRanking` packs accuracy ratio and tie-break elapsed time into a single `double` score (`round(ratio * 10000) * 1e8 + (99_999_999 - TimeTaken)`).
- `RedisLeaderboardStore` updates scores atomically using `ZADD ... GT CH`, acquires `SET NX` rebuild locks, and swaps full rebuilds with `tempKey` + `RENAME` in one transaction. `GetSnapshotAsync` reads top, rank and total and refreshes the TTL in one batched round trip; `EXPIRE` reports whether the key exists.

## Jobs and realtime

- The leaderboard includes only released scores. Closing or updating an exam to release answers queues a refresh. The hourly rebuild also includes quizzes with newly elapsed due dates, even for older attempts.

- `UpdateQuizLeaderboardJob` (enqueued by `ResultSubmittedDomainEventHandler`) updates Redis and, when top entries change, pushes `QuizLeaderboardUpdated` via `QuizLeaderboardRealtimePusher`.
- `RebuildQuizLeaderboardsJob` (`[AutomaticRetry(Attempts = 0)]`, `[DisableConcurrentExecution]`) runs hourly via `Bootstrapper`. It repairs quizzes with attempts in the last 2 hours (`RecentResultsWindow`) and exams released in the last 24 (`ReleasedExamsWindow`).

## Permissions

- All routes require `[Authorize]`.
- `GetLeaderboard` and `Subscribe` verify quiz readability via `IQuizPermissionChecker.EnsureCanReadAsync` (`404` on private quizzes). `Subscribe` / `Unsubscribe` require an active, owned `Ws-Connection-Id`.

## Run and test

- Unit & integration suites: `LeaderboardRankingTests.cs` and `QuizLeaderboardTests.cs` under `backend/QuizMate.IntegrationTests/Tests/`.

## Hazards

- `IQuizLeaderboardManager` and `IQuizLeaderboardEntryProvider` are `public` and extend `IBackgroundJobService` (auto-registered by `AddApplication()`), not `IFeatureService`, because `UpdateQuizLeaderboardJob` and `RebuildQuizLeaderboardsJob` are `public`.
- Never write a score into a missing Redis key: call `IQuizLeaderboardManager.EnsurePopulatedAsync` first, otherwise a concurrent `onlyIfMissing` rebuild treats the lone entry as a full leaderboard. That wait is for writers only.
- Reads never wait: on a missing key `LoadSnapshotAsync` ranks from the database and caches it only when it gets the rebuild lock. Its in-memory order (score, then member text descending) must match Redis `ZREVRANGE`.
- Jobs must swallow/log realtime push errors (never fail a job because a socket disconnected) and rethrow Redis errors so Hangfire retries.

## Read next

- [Background job pattern](../patterns/background-job.md)
- [Realtime push pattern](../patterns/realtime-push.md)
- [Results area](results.md)
