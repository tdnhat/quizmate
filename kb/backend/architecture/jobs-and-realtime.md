---
kind: architecture
title: Background jobs and realtime updates
status: as-built
owner: backend team
updated: 2026-12-21
related: [backend/architecture/persistence, backend/architecture/domain-model, backend/patterns/domain-event, backend/patterns/background-job, backend/patterns/realtime-push]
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

- **Public contracts:** Follow [scoped registration](cqrs.md#feature-services-and-registration) for job helpers and pushers.
- **Idempotency & retries:** Pass small IDs, re-load state from PostgreSQL, let transient storage/Redis errors throw so Hangfire retries, and swallow/log non-fatal SignalR push errors.
- **Recurring jobs:** Declare the stable ID and schedule in `[RecurringJobAttribute]` on the job. `Bootstrapper` discovers and registers the schedules in UTC for `CleanAbandonedQuizSessionsJob`, `RebuildQuizLeaderboardsJob`, and `GenerateParentWeeklyDigestsJob`.

### Worker configuration

| Environment variable | Behaviour |
| --- | --- |
| `BackgroundJobs__Enabled` | Enables scheduling and storage. Defaults to `true` in Development and `false` elsewhere. |
| `ConnectionStrings__BackgroundJobs` | Optional PostgreSQL connection string. Defaults to `ConnectionStrings__DefaultConnection`. |
| `BackgroundJobs__WorkerEnabled` | Starts the Hangfire worker inside the API host. Defaults to `true`. Set it to `false` on a scheduler-only instance that shares job storage with an active worker. |
| `BackgroundJobs__WorkerCount` | Defaults to two concurrent workers per API instance. |
| `BackgroundJobs__PrepareSchema` | Lets Hangfire create and update its `hangfire` schema and tables. Defaults to `true`. Set it to `false` once the required schema version has been provisioned separately. |
| `BackgroundJobs__DashboardEnabled` | Enables `/hangfire` in Development only, with Hangfire's local-request authorization. Defaults to `false`. |

Hangfire manages its schema independently of EF Core migrations. When schema preparation is enabled, the job storage account needs permission to create or update those objects. Keep at least one worker host running for scheduled and recurring jobs.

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
