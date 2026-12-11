# Backend development guide

New features follow the [architecture standard](../kb/architecture/overview.md), with Quiz Reviews and Quiz Leaderboard as reference patterns in [the backend KB](../kb/digest.md). Use this guide to work on existing features. Use the current checkout to establish how a feature runs today, and [architecture decisions](../kb/architecture/decisions.md) for the migration history and contract notes.

## Feature layout

Feature messages, handlers and services live under `Application/<Area>/{Commands,Queries}/<Feature>/`. Read services apply access scope before projecting through the response DTO's `GetSelection()`. Write services own the commit boundary. `ReferenceLayoutTests` checks message placement and handler names across the application.

## Commands and queries

Start with the transport action, its current authorization, and the React caller. Check the response body, status and any persisted effect before changing the implementation. [CategoryController](../backend/QuizMate.Api/Controllers/CategoryController.cs) and [CategoryTests](../backend/QuizMate.IntegrationTests/Tests/CategoryTests.cs) provide a small example of both paths.

| Existing endpoint | Flow |
| --- | --- |
| `GET /api/categories/by-slug/{slug}` | The controller dispatches `GetCategoryBySlugQuery`. The service filters active categories by slug and projects with `CategoryResponse.GetSelection()`. Anonymous access, `quizCount` (published public quizzes) and `404` for unknown or inactive slugs are the contract. |
| `POST /api/categories`, `PUT /api/categories/{id}`, `POST /api/categories/{id}/toggle-featured` | Return the category ID as a JSON number. Create returns `201 Created` with `Location`. The admin UI refreshes the management list and active category options after the write. |
| `POST /api/categories/{id}/toggle-active` | Returns `{ id, isActive }` from the saved category. The admin UI uses `isActive` immediately for feedback. Read inactive categories through `GET /api/categories/management`. |
| `DELETE /api/categories/{id}?reassignToCategoryId=...` | Returns `409` when subcategories exist or when a quiz or one of its published copies references the category and no target is provided. With an active target, the service reassigns every reference with one bulk update and deletes the category in the same transaction. |
| `POST /api/quizzes/drafts`, `PUT /api/quizzes/{id}/draft` | Save incomplete content and return `id`, `draftVersion`, `status`, `publishedId`, `hasUnpublishedChanges`, and `questions` with `id` and `answerIds` in submission order. Studio matches IDs to the local keys it sent and keeps the current editor contents. |
| `GET /api/quizzes/{id}/draft` | Returns the full authoring detail when Studio opens the quiz. Discovery and play read the published copy. |
| `POST /api/quizzes/{id}/publish` | Checks `expectedDraftVersion` (`409`), then validates the whole draft and returns `400` with every problem in `errors` (`questionIndex`, `field`, `message`). It records a `quiz_publish_trackings` row (`409` while another publish of the quiz is in progress) with the caller's `Ws-Connection-Id`. Both paths return tracking. Inline completion returns `200`. Drafts above `QuizPublishDefaults.InlineQuestionLimit` go to `PublishQuizJob` and return `202 Accepted` with a status URL. |
| `GET /api/quizzes/{id}/publish-trackings/{trackingId}` | Returns the tracking row (`InProgress`, `Succeeded` or `Failed` with `errorMessage`). It is the fallback for clients that miss the realtime notice. |
| `POST /api/quizzes/{id}/archive`, `POST /api/quizzes/{id}/reactivate` | Archive stops new discovery and hosting. Reactivate makes the latest publication playable again without applying draft edits. Open rooms continue using the version captured at room creation. |
| `POST /api/quiz-sessions` | Returns `201 Created` with the numeric session ID and a `Location` header. The host lobby reads the join code from `GET /api/quiz-sessions/{id}`. |

`Quiz.Publish` clones the draft into a new `Quizzes` row with status `PublishedCopy`: every cloned quiz, question and answer starts with `Id = 0`, so EF inserts fresh rows, and the copy owns its questions (`QuizId` is the copy ID). The authoring row then points `published_id` and `published_on` at the copy and clears `has_unpublished_changes`. The first publish moves a draft to `Published`; an archived quiz stays archived. `IQuizPublishExecutor` runs this in one transaction for both the inline and the job path, rechecks the tracked `xmin`, and after commit pushes `QuizPublishSucceeded` or `QuizPublishFailed` (`QuizPublishHub`) to the stored connection through `WebSocketHub`. Failures are written to the tracking row, never left `InProgress`.

Public reads return the original quiz ID and its current `publishedId`, and read titles, questions and answers from that copy. Solo attempts submit the `publishedId` to `POST /api/results`; older clients that omit it use the current copy. Sessions and results pin a copy, and their answers store the copy's quiz ID, so question and answer IDs a player sees differ from the draft IDs the authoring response returns. Library, Saved Quizzes and Studio keep using the original quiz ID. `IQuizRepository.GetQuery()` excludes copies; deleting the original removes its copies, results, sessions and trackings through database cascades.

The create-with-publish and direct-update routes publish synchronously in the same transaction, without a tracking row. `Quiz.Duplicate` builds a private draft for a new owner from the draft (owner) or the current copy (anyone else).

Quiz create, update, duplicate, archive, reactivate and visibility changes return the quiz ID as a JSON number. Library refreshes the relevant list, and Studio loads the authoring detail from `GET /api/quizzes/{id}/draft` when opened. `POST /api/results` returns `201 Created` with the numeric result ID and a `Location` header. The results screen loads the saved attempt from `GET /api/results/{id}`.

Studio sends the saved `draftVersion` as `expectedDraftVersion` when publishing. A successful tracking outcome supplies `publishedId`. Studio keeps existing draft question and answer IDs when publishing, and marks the cached authoring detail stale for the next open. The publish client polls the tracking endpoint while waiting for a background outcome and stops once SignalR or polling reports completion.

Keep request records as data and let handlers delegate to the feature service. Pass cancellation from the transport boundary. Apply resource access filters in reads as well as writes. Keep filtering, ordering and pagination in SQL before materialising results.

### Trace a scoped read

`GET /api/results/{id}` flows through [ResultController](../backend/QuizMate.Api/Controllers/ResultController.cs), `GetResultByIdQuery` and [ResultQueryService](../backend/QuizMate.Application/Results/Queries/Results/ResultQueryService.cs). The service composes the query on `IResultRepository.GetQuery()`: it filters by result ID and, for regular users, by owner, then projects with `ResultResponse.GetSelection()`. A scoped miss for a regular user runs an existence query to keep the API's distinction between `403` and `404`. [ResultTests](../backend/QuizMate.IntegrationTests/Tests/ResultTests.cs) covers owner, admin, other user and unknown ID.

## Transactions and realtime behaviour

Each command saves once. When an entity raises a domain event, `UnitOfWorkBase.SaveChangesAsync` opens the transaction and runs the event handlers inside it, so the change and its reactions commit together. Submitting a result works this way: `Result.Submit` raises `ResultSubmittedDomainEvent`, and `ResultSubmittedDomainEventHandler` defers `UpdateQuizLeaderboardJob` through `IBackgroundJobManager` (`TransactionalJobFlushInterceptor` enqueues it on commit and deletes it on rollback).

Guard rows that several requests may change at once with PostgreSQL's `xmin` as the row version: `entity.Property<uint>("xmin").IsRowVersion()` in the entity's configuration. No column is created; a save that lost the race throws `DbUpdateConcurrencyException`, which the API returns as `409`. `QuizSession` uses it, because the host's start, next question and end, and `CleanAbandonedQuizSessionsJob`, all write the same row. Derived quiz metrics (`QuestionCount`, `Rating`, `Completions`) are computed in queries rather than stored as columns ([ADR 0005](adr/0005-derived-values-and-rebuildable-caches.md)).

- Prefer one save for a single logical write. Use `ExecuteTransactionAsync` when later steps need data that an earlier save produced, as in Identity registration and default role assignment. Load and stage writes inside the callback so a retry can rebuild state. Keep image storage, outbound HTTP and SignalR notifications outside the database transaction.
- Live sessions change over REST. After the command saves, the feature's realtime pusher finds the host and active participants, resolves their subscribed connections, and sends a `WebSocketMessage` through `IWebSocketService`. The pusher logs failures in this notification path. Join checks connection ownership before saving and again when adding the subscription. If registration fails after saving, the client can join again with an active connection.
- [WebSocketHub](../backend/QuizMate.Api/Hubs/WebSocketHub.cs) only receives connections. When one opens it stores it and sends `NotifyConnectionId`/`WsConnected` with the connection id; when one closes it lets its participants leave and forgets it. Clients send the id in the `Ws-Connection-Id` header of REST requests: joining a session subscribes that connection to the `QuizSessionHub` hub with the session id, and the id is echoed as `senderId`.
- Every message is `{ action, data: { senderId, messageContentType, message } }` on the `ReceiveMessage` client method. `WebSocketEnum.ActionType` names the hub (`action`) and `WebSocketEnum.MessageContentType` what happened; its numbers are the client contract, so add members and never renumber. Compare host and participant behaviour against the [realtime client](../frontend/src/services/signalr/hubs/webSocketHub.ts), the [quiz session client](../frontend/src/services/signalr/hubs/quizSessionHub.ts) and [QuizSessionTests](../backend/QuizMate.IntegrationTests/Tests/QuizSessionTests.cs).
- `RedisWebSocketConnectionStore` owns the connection and subscription indexes. Redis transactions update them together, and SignalR uses the shared Redis backplane to deliver messages across API instances.
- Build every Redis key with `CacheKeys` from a template in `CacheConst.RedisCacheKeys`: an upper-case constant with `:`-separated, kebab-case segments, for example `WS_USER_HUB_CONNECTION_IDS = "{0}ws:user:{1}:hub-key:{2}:connections"`. Templates used with `IDatabase` start with `{0}`, the `RedisSettings:InstanceName` prefix. Values stored through `IDistributedCacheRepository` leave it out, because the distributed cache adds the prefix itself. The subscription TTL uses the waiting and active limits in `QuizSessionLifetime` plus one cleanup interval.
- Limit costly or guessable calls with `IRateLimitService`: fixed windows counted in Redis, so every instance shares the count. Each `RateLimitPolicy` has a rule under `RateLimits` in configuration (`PermitLimit`, `WindowSeconds`). Going over throws `TooManyRequestsException`, which the API returns as `429` with `Retry-After`. Sign-in counts failed attempts per hashed email (5 in 15 minutes) and clears them on success; AI quiz drafts count every request per user (20 an hour).
- `QuizSessionCommandService` applies host controls. `QuizSessionQueryService` scopes session reads and calls `IQuizSessionResultsProvider` for standings. The realtime pusher uses the same reader for messages that carry final standings.
- `SessionParticipantCommandService` uses the participant repository for joining, leaving and submitting answers. The join and answer results go back in the REST response to the caller; the rest of the session learns about them from the pushed messages.
- Use DTOs at the transport boundary to control payloads. For session results, the integration tests exercise the host and participant receiving `QuizSessionCompleted`, where serialising an EF graph previously broke the realtime connection.

## Outbound calls and tracing

- Calls to the AI service are signed by `QuizAiServiceHmacHandler` when `QuizAiService:ApiKey` and `QuizAiService:SecretKey` are set: `X-Api-Key`, `X-Timestamp` (Unix seconds) and `X-HMAC-Signature`, the upper-case hex HMAC-SHA256 of `{timestamp}.{raw body}`. The AI service must recompute it over the raw body, compare in constant time and reject timestamps more than 300 seconds away. The [local mock](../dev/mock-ai-service/server.py) does exactly that, so docker compose exercises the whole check.
- Tracing is off until `Tracing:Url` names an OTLP collector (`Tracing:Protocol` `Grpc` or `HttpProtobuf`). It records incoming requests (not OPTIONS or `/health`), outbound HTTP and PostgreSQL commands, and outbound requests carry `traceparent`.

## Background jobs

Derive each job from `BaseJob` and put it in the feature's `Jobs` folder in Application. Name a job that reacts to a use case `On<Action>Job`, for example `OnDeleteAvatarImageJob`. Name a recurring job after its work, for example `CleanExpiredQuizSessionsJob`. Every concrete `BaseJob` is registered as scoped, and Hangfire resolves it in a new DI scope for each execution.

Give the job a public `ExecuteAsync(..., CancellationToken cancellationToken)` method. Hangfire persists that method and its argument values and replaces the token with the worker's own. Log failures with the job's injected logger and rethrow so Hangfire records them and applies its retry policy.

Give a recurring job `[AutomaticRetry(Attempts = 0)]` and `[DisableConcurrentExecution(timeoutInSeconds: 60)]` on `ExecuteAsync`: the next scheduled run does the same work, so retries only pile up, and two servers must not run it at once. Keep its work idempotent.

```csharp
public class OnExpireQuizSessionJob : BaseJob
{
    private readonly ILogger<OnExpireQuizSessionJob> _logger;

    public OnExpireQuizSessionJob(IQuizSessionRepository sessions, ILogger<OnExpireQuizSessionJob> logger)
    {
        _logger = logger;
    }

    public async Task ExecuteAsync(int sessionId, CancellationToken cancellationToken)
    {
        try
        {
            // Load the current state and apply the change
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Could not expire quiz session {SessionId}", sessionId);
            throw;
        }
    }
}
```

Inject `IBackgroundJobManager` where a job is created, and name the field `_backgroundJobManager`:

```csharp
_backgroundJobManager.Enqueue<OnExpireQuizSessionJob>(job => job.ExecuteAsync(sessionId, CancellationToken.None));
```

The manager follows the scope's database transaction:

- Outside a transaction, `Enqueue` reaches Hangfire at once. Call it after `SaveChangesAsync` returns.
- Inside `ExecuteTransactionAsync`, or a save that dispatches domain events, `Enqueue` parks the job. `TransactionalJobFlushInterceptor` releases it when that transaction commits.
- When the transaction rolls back, the interceptor deletes the jobs parked by that transaction.
- A failure while flushing is logged and does not fail the committed request. Job storage is a separate connection, so a feature that must guarantee delivery after commit still needs a transactional outbox.

`PUT /api/auth/me` and `POST /api/auth/me/change-password` return `200` with the numeric user ID. Settings calls `GET /api/auth/me` after saving profile details and writes the result to the auth cache. Password changes use the successful response to confirm the save.

When a user replaces or resets their avatar, the profile command saves the new avatar URL before enqueuing `OnDeleteAvatarImageJob` with the old image's public ID. The avatar response reflects the saved URL immediately. When background jobs are disabled or enqueueing fails, the command runs the same job inline.

Quiz deletion enqueues `OnDeleteQuizThumbnailJob` after committing the quiz and its dependent records. The job checks current quiz and question references before deleting the image. When background jobs are disabled, the command runs the same job inline. If enqueueing fails, the command logs the failure and returns the successful quiz deletion response.

Quiz updates compare the saved thumbnail and question image URLs with their previous values. After commit, the command enqueues the same cleanup job for each URL removed by the update. The thumbnail and question image upload routes currently share the same storage operation.

`CleanAbandonedQuizSessionsJob` runs every 15 minutes (UTC). It completes sessions still Waiting two hours after they were created and sessions still Active six hours after they started. The update re-checks the status, so a session the host ends or starts meanwhile is left alone. A completed session stops accepting participants and releases its join code. Clients still connected are not notified.

- Pass entity IDs or small argument values, then load current state in the job. Keep a job's type name, `ExecuteAsync` signature and arguments stable, because deployments can consume jobs persisted by earlier versions.
- Make job effects idempotent, including when two attempts overlap. Pass an explicit actor ID when the job requires an identity.
- Declare `[RecurringJobAttribute("StableJobId", "0 * * * *")]` on the job and expose `public Task ExecuteAsync(CancellationToken cancellationToken)`. [`Bootstrapper`](../backend/QuizMate.Infrastructure/Hangfire/Bootstrapper.cs) discovers the job and registers its schedule in UTC when background jobs are enabled. Keep the ID stable across renames. When retiring a schedule, remove its stored ID from Hangfire as part of the release.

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
- Add migrations to the existing EF history in `QuizMate.Infrastructure/Migrations`. The CI migration bundle must succeed before deploying to production. Local and test hosts opt in with `Database:MigrateOnStartup`. The API skips startup migrations in `Production`. Check the database target before running a migration.
