---
kind: pattern
name: background-job
applies_to: [all]
exemplar: [backend/QuizMate.Application/Leaderboards/Jobs/UpdateQuizLeaderboardJob.cs, backend/QuizMate.Infrastructure/Hangfire/Bootstrapper.cs]
architecture: backend/architecture/jobs-and-realtime.md
related: [backend/patterns/domain-event, backend/patterns/realtime-push, backend/patterns/transaction-boundary]
owner: backend team
status: current
updated: 2026-12-21
---

## When

Deferring slow, cross-boundary, or outbound work (Redis updates, image deletion, large quiz publishing, periodic cleanup) to Hangfire.

## Exemplar

`UpdateQuizLeaderboardJob` (on-demand via `IBackgroundJobManager`) and `RebuildQuizLeaderboardsJob` (recurring via `Bootstrapper`).

## Steps

1. Create `backend/QuizMate.Application/<Area>/Jobs/<Name>Job.cs` deriving from `BaseJob` (`backend/QuizMate.Application/Abstractions/Jobs/BaseJob.cs`). `AddJobsFromAssembly` registers it automatically.
2. Pass only small IDs/keys to `ExecuteAsync(..., CancellationToken cancellationToken)`. Re-read current state from PostgreSQL rather than trusting stale snapshots.
3. Ensure idempotency: a duplicate execution or retry must leave the system in the same valid state. Let transient storage/Redis exceptions rethrow so Hangfire retries; swallow and log non-fatal SignalR push failures.
4. Enqueue via `IBackgroundJobManager.Enqueue<TJob>(...)` from a domain event handler or inside `ExecuteTransactionAsync` so `TransactionalJobFlushInterceptor` flushes on commit and deletes on rollback.
5. For recurring jobs, add `[RecurringJobAttribute("StableJobId", "0 * * * *")]` to the job and expose `public Task ExecuteAsync(CancellationToken cancellationToken)`. The Hangfire bootstrapper discovers it and registers the schedule in UTC. Use `[AutomaticRetry(Attempts = 0)]` and `[DisableConcurrentExecution(...)]` on the execution method for recurring work that can wait for its next run.

## Checks

- `PlumbingTests.ApiHost_ResolvesEveryHandlerAndJob` (when tests are requested)
- `BackgroundJobTests` / `QuizLeaderboardTests` verify commit-flush and rollback-delete behaviour.

## Gotchas

- Public job constructors need public dependencies. Follow [scoped registration](../architecture/cqrs.md#feature-services-and-registration) as in `IQuizLeaderboardManager`.
- Never inject `ICurrentUser` into a job or a pusher called by a job; pass `userId` explicitly if needed.

## Related

`patterns/domain-event`, `patterns/realtime-push`, `patterns/transaction-boundary`.
