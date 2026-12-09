# Backend development guide

New features follow the [architecture standard](architecture/architecture-overview.md), with Quiz Reviews as the [reference implementation](architecture/reference-implementation.md). Use this guide to work on existing features. Use the current checkout to establish how a feature runs today, and the [refactoring guidelines](architecture/refactoring-guidelines.md) to see which features still use the legacy layout and when each one moves.

## Resolve the layout first

| Feature | Layout today | Where the use case lives |
| --- | --- | --- |
| Quiz Reviews | Reference: `<Area>/{Commands,Queries}/<Feature>/` | `QuizReviewCommandService`, `QuizReviewQueryService` |
| Categories, saved quizzes, results, quizzes, quiz sessions, account | Legacy: flat `Application/<Area>/` folder | One `<Feature>Service` per area, behind an `I<Feature>Service` interface |

Every feature already dispatches commands and queries, projects reads with `GetSelection()` on the response DTO, and commits through `IUnitOfWork`. A behavioural fix in a legacy feature stays in its current layout; moving it is a separate pull request (see the [rules for refactoring changes](architecture/refactoring-guidelines.md#rules-for-every-refactoring-change)). `LegacyLayoutTests` rejects new types in the legacy namespaces, so new use cases go into the reference layout even when their area has not moved yet.

## Commands and queries

Start with the transport action, its current authorization, and the React caller. Check the response body, status and any persisted effect before changing the implementation. [CategoryController](../backend/QuizMate.Api/Controllers/CategoryController.cs) and [CategoryTests](../backend/QuizMate.IntegrationTests/Tests/CategoryTests.cs) provide a small example of both paths.

| Existing endpoint | Flow |
| --- | --- |
| `GET /api/categories/slug/{slug}` | The controller dispatches `GetCategoryBySlugQuery`. The service filters by slug and projects with `CategoryResponse.GetSelection()`. Anonymous access, `quizCount` and `404` for unknown slugs are the contract. |
| `POST /api/categories/toggle-featured/{id}` | The controller dispatches `ToggleFeaturedCategoryCommand`. The service checks the admin role, loads the tracked category, calls `Category.ToggleFeatured` and commits once. |

Keep request records as data and let handlers delegate to the feature service. Pass cancellation from the transport boundary. Apply resource access filters in reads as well as writes. Keep filtering, ordering and pagination in SQL before materialising results.

### Trace a scoped read

`GET /api/results/{id}` flows through [ResultController](../backend/QuizMate.Api/Controllers/ResultController.cs), `GetResultByIdQuery` and [ResultService](../backend/QuizMate.Application/Results/ResultService.cs). The service composes the query on `IResultRepository.GetQuery()`: it filters by result ID and, for regular users, by owner, then projects with `ResultResponse.GetSelection()`. A scoped miss for a regular user runs an existence query to keep the API's distinction between `403` and `404`. [ResultTests](../backend/QuizMate.IntegrationTests/Tests/ResultTests.cs) covers owner, admin, other user and unknown ID.

## Transactions and realtime behaviour

Each command saves once. When an entity raises a domain event, `UnitOfWorkBase.SaveChangesAsync` opens the transaction and runs the event handlers inside it, so the change and its reactions commit together. Submitting a result works this way: `Result.Submit` raises `QuizCompletedDomainEvent`, and its handler increments the quiz's completion count in the same transaction.

- Prefer one save for a single logical write. Use `ExecuteTransactionAsync` only when later steps need data that an earlier save produced. Keep image storage, outbound HTTP and SignalR notifications outside the database transaction.
- Live sessions change over REST and push over the realtime connection. The flow is: controller → command → service saves → `I<Feature>RealtimePusher` (a domain service) → `<Feature>RealtimeDomainEvent` → its handler finds the users' connections through `IWebSocketConnectionQueryService` and sends one `WebSocketMessage` through `IWebSocketService`. The pusher dispatches the event after the commit, outside the unit of work, and the handler logs failures instead of throwing, so a failed push never fails a saved change.
- [WebSocketHub](../backend/QuizMate.Api/Hubs/WebSocketHub.cs) only receives connections. When one opens it stores it and sends `NotifyConnectionId`/`WsConnected` with the connection id; when one closes it lets its participants leave and forgets it. Clients send the id in the `Ws-Connection-Id` header of REST requests: joining a session subscribes that connection to the `QuizSessionHub` hub with the session id, and the id is echoed as `senderId`.
- Every message is `{ action, data: { senderId, messageContentType, message } }` on the `ReceiveMessage` client method. `WebSocketEnum.ActionType` names the hub (`action`) and `WebSocketEnum.MessageContentType` what happened; its numbers are the client contract, so add members and never renumber. Compare host and participant behaviour against the [realtime client](../frontend/src/services/signalr/hubs/webSocketHub.ts), the [quiz session client](../frontend/src/services/signalr/hubs/quizSessionHub.ts) and [QuizSessionTests](../backend/QuizMate.IntegrationTests/Tests/QuizSessionTests.cs).
- Connections and subscriptions live in Redis. `WebSocketConnectionControlService` writes them in one Redis transaction per change and `WebSocketConnectionQueryService` reads them; both are in `QuizMate.Infrastructure.Caching.Service`. SignalR sends go through the Redis backplane, so several API instances can serve the same session.
- Build every Redis key with `CacheKeyHelper` from a template in `CacheConst.RedisCacheKeys`: an upper-case constant with `:`-separated, kebab-case segments, for example `WS_USER_HUB_CONNECTION_IDS = "{0}ws:user:{1}:hub-key:{2}:connections"`. Templates used with `IDatabase` start with `{0}`, the `RedisSettings:InstanceName` prefix. Values stored through `IDistributedCacheRepository` leave it out, because the distributed cache adds the prefix itself. Take expirations from `CacheExpTime`. Connection keys expire after the longest a session can live (`CleanAbandonedQuizSessionsJob.WaitingTimeout + ActiveTimeout`), so a subscription made at join lasts the whole session; change those timeouts and the store follows.
- Limit costly or guessable calls with `IRateLimitService`: fixed windows counted in Redis, so every instance shares the count. Each `RateLimitPolicy` has a rule under `RateLimits` in configuration (`PermitLimit`, `WindowSeconds`). Going over throws `TooManyRequestsException`, which the API returns as `429` with `Retry-After`. Sign-in counts failed attempts per hashed email (5 in 15 minutes) and clears them on success; AI quiz drafts count every request per user (20 an hour).
- `QuizSessionService` checks access and owns session changes. It calls `IQuizSessionResultsReader` to read and rank participants for the results endpoint, and the pusher calls it for the two messages that carry final standings.
- `SessionParticipantCommandService` owns joining, leaving and submitting answers. The join and answer results go back in the REST response to the caller; the rest of the session learns about them from the pushed messages.
- Use DTOs at the transport boundary to control payloads. For session results, the integration tests exercise the host and participant receiving `QuizSessionCompleted`, where serialising an EF graph previously broke the realtime connection.

## Background jobs

Derive each job from `BaseJob` (which extends `HangfireWorker`) and put it in the feature's `Jobs` folder in Application. Name a job that reacts to a use case `On<Action>Job`, for example `OnDeleteAvatarImageJob`. Name a recurring job after its work, for example `CleanExpiredQuizSessionsJob`. Every concrete `BaseJob` is registered as scoped, and Hangfire resolves it in a new DI scope for each execution.

Give the job a public `ExecuteAsync(..., CancellationToken cancellationToken)` method. Hangfire persists that method and its argument values and replaces the token with the worker's own. Wrap the body in `try`/`catch`, call `AlertAsync(GetType().Name, ex.Message)` and rethrow so Hangfire records and retries the failure.

```csharp
public class OnExpireQuizSessionJob : BaseJob
{
    public OnExpireQuizSessionJob(IQuizSessionRepository sessions, IServiceScopeFactory serviceScopeFactory)
        : base(serviceScopeFactory) { /* ... */ }

    public async Task ExecuteAsync(int sessionId, CancellationToken cancellationToken)
    {
        try
        {
            // Load the current state and apply the change
        }
        catch (Exception ex)
        {
            await AlertAsync(GetType().Name, ex.Message);
            throw;
        }
    }
}
```

Inject `IBackgroundJobManager` where a job is created, and name the field `_backgroundJobManager`:

```csharp
_backgroundJobManager.Enqueue<OnExpireQuizSessionJob>(_ => _.ExecuteAsync(sessionId, CancellationToken.None));
_backgroundJobManager.Schedule<OnExpireQuizSessionJob>(_ => _.ExecuteAsync(sessionId, CancellationToken.None), expiresAt);
```

The manager follows the scope's database transaction:

- Outside a transaction, `Enqueue` and `Delete` reach Hangfire at once. Call them after `SaveChangesAsync` returns.
- Inside `ExecuteTransactionAsync`, or a save that dispatches domain events, `Enqueue` stores the job as scheduled and `Delete` waits. `TransactionalJobFlushInterceptor` enqueues those jobs and applies the deletions when the outermost transaction commits.
- When the transaction rolls back, the interceptor deletes the jobs that were enqueued, scheduled or continued during it.
- A failure while flushing is logged and does not fail the committed request. Job storage is a separate connection, so a feature that must guarantee delivery after commit still needs a transactional outbox.

When a user replaces or resets their avatar, the profile command saves the new avatar URL before enqueuing `OnDeleteAvatarImageJob` with the old image's public ID. The profile response reflects the saved URL immediately. When background jobs are disabled or enqueueing fails, the command runs the same job inline.

Quiz deletion enqueues `OnDeleteQuizThumbnailJob` after committing the quiz and its dependent records. The job checks current quiz and question references before deleting the image. When background jobs are disabled, the command runs the same job inline. If enqueueing fails, the command logs the failure and returns the successful quiz deletion response.

Quiz updates compare the saved thumbnail and question image URLs with their previous values. After commit, the command enqueues the same cleanup job for each URL removed by the update. The thumbnail and question image upload routes currently share the same storage operation.

`CleanAbandonedQuizSessionsJob` runs every 15 minutes (UTC). It completes sessions still Waiting two hours after they were created and sessions still Active six hours after they started. The update re-checks the status, so a session the host ends or starts meanwhile is left alone. A completed session stops accepting participants and releases its join code. Clients still connected are not notified.

- Pass entity IDs or small argument values, then load current state in the job. Keep a job's type name, `ExecuteAsync` signature and arguments stable, because deployments can consume jobs persisted by earlier versions.
- Make job effects idempotent, including when two attempts overlap. Pass an explicit actor ID when the job requires an identity.
- Register a recurring job in [`Bootstrapper`](../backend/QuizMate.Infrastructure/Hangfire/Bootstrapper.cs) with `IRecurringJobManager.AddOrUpdate<TJob>(nameof(TJob), job => job.ExecuteAsync(CancellationToken.None), cron, options)`. The job name is its stable ID. Give the time zone explicitly. `Bootstrapper` runs when background jobs are enabled, so every instance updates the same schedule.

### Configuration

| Environment variable | Behaviour |
| --- | --- |
| `BackgroundJobs__Enabled` | Enables scheduling and storage. Defaults to `true` in Development and `false` elsewhere. |
| `ConnectionStrings__BackgroundJobs` | Optional PostgreSQL connection string. Defaults to `ConnectionStrings__DefaultConnection`. |
| `BackgroundJobs__WorkerEnabled` | Starts the Hangfire worker inside the API host. Defaults to `true`. Set it to `false` on a scheduler-only instance that shares job storage with an active worker. |
| `BackgroundJobs__WorkerCount` | Defaults to two concurrent workers per API instance. |
| `BackgroundJobs__PrepareSchema` | Lets Hangfire create and update its `hangfire` schema and tables. Defaults to `true`. Set it to `false` once the required schema version has been provisioned separately. |
| `BackgroundJobs__DashboardEnabled` | Enables `/hangfire` in Development only, with Hangfire's local-request authorization. Defaults to `false`. |

Hangfire manages its schema independently of EF Core migrations. When schema preparation is enabled, the job storage account needs permission to create or update those objects. Keep at least one worker host running for scheduled and recurring jobs.

## Integration tests and migrations

- Use the [API test factory](../backend/QuizMate.IntegrationTests/Infrastructure/QuizMateApiFactory.cs) to exercise the real API, authentication and PostgreSQL. The factory replaces image storage and AI with fakes. Use the closest test as a starting point and assert the response and persisted effect, including ownership or host access where relevant.
- Retain the existing integration fixtures and naming. When a change fixes a `*_KnownIssue` or `*_KnownGap`, rewrite that assertion to cover the intended behaviour.
- Add migrations to the existing EF history in `QuizMate.Infrastructure/Migrations`. Production applies them with the EF migrations bundle from CI; `Database:MigrateOnStartup` lets local and test hosts apply them at startup. Check the database target before running a migration.
