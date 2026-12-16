---
kind: architecture
title: Background jobs and realtime updates
status: as-built
owner: backend team
updated: 2026-12-10
related: [architecture/persistence, architecture/domain-model, patterns/domain-event, patterns/background-job, patterns/realtime-push]
---

## Domain events and transaction-aware job enqueueing

Cross-transaction side effects never run inside a database transaction directly (transient retries or rollbacks would corrupt external state). Instead:

1. An entity raises a lightweight `IDomainEvent` record (carrying IDs/values only) via `AddDomainEvent`.
2. `UnitOfWorkBase.SaveChangesAsync` dispatches the event inside the active transaction to `IDomainEventHandler<T>` in `backend/QuizMate.Application/DomainEventHandlers/`.
3. The handler (or command service inside `ExecuteTransactionAsync`) enqueues a job through `IBackgroundJobManager`.
4. `BackgroundJobManager` (`backend/QuizMate.Infrastructure/Hangfire/BackgroundJobManager.cs`) checks if a `DbTransaction` is active: if so, it schedules the job at `DateTimeOffset.MaxValue` and registers it with `TransactionalJobFlushInterceptor`.
5. On commit, `TransactionalJobFlushInterceptor` moves the job to `EnqueuedState`; on rollback, it moves it to `DeletedState`.

## Hangfire topology and job rules

Hangfire runs on PostgreSQL storage (`backend/QuizMate.Infrastructure/Hangfire/HangfireServiceCollectionExtensions.cs`) and executes concrete subclasses of `BaseJob` (`backend/QuizMate.Application/Abstractions/Jobs/BaseJob.cs`).

- **Public contracts:** Because Hangfire activates `public` job classes via DI, services injected into a job constructor (`IQuizLeaderboardManager`, `IQuizLeaderboardEntryProvider`, `IQuizPublishExecutor`) must be `public interface` contracts registered explicitly in `AddApplication()`, not `internal` `: IFeatureService` interfaces.
- **Idempotency & retries:** Pass small IDs, re-load state from PostgreSQL, let transient storage/Redis errors throw so Hangfire retries, and swallow/log non-fatal SignalR push errors.
- **Recurring jobs:** Declare the stable ID and schedule in `[RecurringJobAttribute]` on the job. `Bootstrapper` discovers and registers the schedules in UTC for `CleanAbandonedQuizSessionsJob`, `RebuildQuizLeaderboardsJob`, and `GenerateParentWeeklyDigestsJob`.

## SignalR (`WebSocketHub`) and Redis backplane

`WebSocketHub` (`backend/QuizMate.Api/Hubs/WebSocketHub.cs`) is mapped at `/hubs/websocket` (`[Authorize]`), injects only `ICommandDispatcher` and `ILogger<WebSocketHub>`, and manages connection lifetimes (`ConnectWebSocketCommand`, `LeaveQuizSessionCommand`, `DisconnectWebSocketCommand`).

- **Redis lifetime:** SignalR and the distributed cache each own a dedicated connection multiplexer. Application stores share a separate DI singleton so shutdown order cannot close another consumer’s subscriptions.
- **Connection tracking:** `RedisWebSocketConnectionStore` (`backend/QuizMate.Infrastructure/Caching/Service/RedisWebSocketConnectionStore.cs`) tracks user connections and channel subscriptions in Redis, backed by a SignalR Redis backplane.
- **Pushers:** Area pushers (`QuizSessionRealtimePusher`, `QuizLeaderboardRealtimePusher`, `QuizPublishRealtimePusher`) implement `IRealtimePusher` interfaces, use `WebSocketServiceExtensions`, and never inject `ICurrentUser` when called from background jobs.
- **Wire enums:** `WebSocketEnum.ActionType` (`[StringValue]` names) and `WebSocketEnum.MessageContentType` (numbered contract values in `backend/QuizMate.Domain/Enums/RealtimeEnums.cs`) are part of the client contract; never renumber existing entries.

## Read next

- [Background job pattern](../patterns/background-job.md)
- [Realtime push pattern](../patterns/realtime-push.md)
- [WebSockets area](../areas/websockets.md)
