# Feature development guide

Follow these steps in order to add a backend feature. Each step names the file to create, the Quiz Reviews file to copy, and the rules to check before moving on. The [checklist](#checklist) at the end is the definition of done.

Before starting, read the [architecture overview](architecture-overview.md). Use [project structure](project-structure.md) to place files and [coding conventions](coding-conventions.md) to name them.

## Step 0. Decide the shape

Write these answers down. They decide every later step.

| Question | Quiz Reviews answer |
| --- | --- |
| Which area owns it? (Which aggregate does every row belong to?) | `Quizzes`: a review belongs to one quiz |
| Feature name (plural) and entity name (singular) | `QuizReviews`, `QuizReview` |
| Routes, verbs and status codes | `GET/POST api/quizzes/{quizId}/reviews`, `GET/PUT/DELETE .../{reviewId}`, `GET .../summary` |
| Who may call each route? | Reads anonymous. Writes signed in |
| What may each caller read or change? | Reads: anyone who can read the quiz. Submit: not the owner, has completed the quiz, once. Update: author. Delete: author or admin |
| Which invariants does the entity hold? | Rating 1 to 5. Comment trimmed, at most 1,000 characters |
| Which rules need the database? | Quiz visibility, ownership, completion, one review per author |
| Which races are possible? | Duplicate submit (unique index). Concurrent rating recalculation (row lock) |
| What else changes when it changes? | No stored derived column; leaderboard updates react via `ResultSubmittedDomainEvent` |
| Does an existing endpoint or frontend caller change? | No |

Design HTTP routes using the [HTTP endpoint conventions](api-endpoints.md). If an existing contract changes, trace the React callers in `frontend/src/api` and the feature API modules before going further.

## Step 1. Domain: entity

Create `QuizMate.Domain/<Area>/Entities/<Entity>.cs` (and `<Entity>.Partial.cs` for rich aggregates; see [Foundation and Pragmatic DDD](foundation-and-ddd.md#5-domain-entity-structure--partial-class-conventions)). Copy [QuizReview](../../backend/QuizMate.Domain/Quizzes/Entities/QuizReview.cs) and [QuizReview.Partial](../../backend/QuizMate.Domain/Quizzes/Entities/QuizReview.Partial.cs).

```csharp
// QuizReview.cs
public partial class QuizReview : FullAuditEntity, IAggregateRoot
{
    public const int MinRating = 1;          // limits shared with the configuration and summary
    protected QuizReview() { }               // for EF Core & lazy-loading proxies

    public int Rating { get; private set; }  // every setter private
    public virtual AppUser Author { get; protected set; } = null!;
}

// QuizReview.Partial.cs
public partial class QuizReview
{
    public static QuizReview Submit(int quizId, int authorId, int rating, string? comment, DateTime submittedAt)
    {
        var review = new QuizReview { QuizId = quizId, AuthorId = authorId };
        review.SetCreatedAt(submittedAt);
        review.SetContent(rating, comment);                                 // invariants in one place
        return review;
    }
}
```

Rules:

- Derive from `Entity`, `AuditEntity`, or `FullAuditEntity` (from `QuizMate.Domain.Common`), and implement `IAggregateRoot` on aggregate roots.
- Keep entities unsealed, provide a `protected` parameterless constructor, and mark every navigation property `virtual` with `protected set` (`ReferenceLayoutTests.Entities_SupportLazyLoadingProxies`).
- Every domain property has a `private set` (or `protected set` on base audit/navigation members). `ReferenceLayoutTests.Entities_ChangeStateOnlyThroughBehaviourMethods` fails otherwise.
- Create through a static factory named for the business act. Change through methods named for the business change.
- Check invariants inside the entity and throw `BadRequestException`. Request validation also checks them, but the entity must stay correct for every caller.
- Take time as a `DateTime` argument when domain logic needs it; `AuditSaveChangesInterceptor` stamps `CreatedAt` (when unset) and `UpdatedAt` automatically on save. Never read the clock in the domain.
- Expose rule questions as methods (`IsAuthoredBy`) so services do not compare fields.
- No EF attributes, no `CancellationToken`, no services.
- Navigation properties that only projections or lazy loading use are `virtual` with `protected set` and initialised with `null!`.

When an existing entity needs to change for your feature, add a behaviour method to it (`Quiz.UpdateRating`) and make the touched property's setter private. Do not migrate the rest of the entity.

## Step 2. Domain: event (only if something else must react)

Add an event only when a change in your entity must trigger work in another feature or across the transaction boundary. Solo submissions need one so `Result` stays decoupled from `Leaderboards` (`ResultSubmittedDomainEvent` enqueues a background job after commit).

Create `QuizMate.Domain/<Area>/DomainEvents/<Entity><Fact>DomainEvent.cs`:

```csharp
public sealed record ResultSubmittedDomainEvent(int QuizId, int UserId) : IDomainEvent;
```

Rules:

- A `record` carrying IDs and values, never entities. The handler or job reloads what it needs.
- Name the fact in the past tense. Raise it from the entity method that causes it, and only when the fact is true.

## Step 3. Domain: repository interface

Create `QuizMate.Domain/<Area>/Repositories/I<Entity>Repository.cs`. Copy [IQuizReviewRepository](../../backend/QuizMate.Domain/Quizzes/Repositories/IQuizReviewRepository.cs).

```csharp
public interface IQuizReviewRepository : IRepository<QuizReview>
{
    IQueryable<QuizReview> GetQueryByQuiz(int quizId);
    Task<QuizReview?> FindByQuizAsync(int quizId, int id, CancellationToken cancellationToken);
    Task<bool> ExistsByAuthorAsync(int quizId, int authorId, CancellationToken cancellationToken);
}
```

Rules:

- Extend `IRepository<TEntity>`. You get `GetQuery()`, `GetQuery(predicate)`, `GetAsync`, `GetWithIncludeAsync`, `GetListAsync`, `GetAllAsync`, `AnyAsync`, `Add`/`AddRange`, `Update`/`UpdateRange`, `Remove`/`RemoveRange`, `LoadReferenceAsync`, `LoadCollectionAsync`, and `QueryCollection`.
- Add a method only when a predicate or aggregate is used twice or needs a name. Services compose everything else on `GetQuery`.
- Scope child lookups by their parent (`FindByQuizAsync(quizId, id)`) so a review ID from another quiz is a miss.
- Never add `SaveChanges` methods. Tracked entities are saved by the unit of work.

## Step 4. Infrastructure: configuration, repository, migration

**Configuration.** Create `QuizMate.Infrastructure/Data/Configurations/<Area>/<Entity>Configuration.cs`. Copy [QuizReviewConfiguration](../../backend/QuizMate.Infrastructure/Data/Configurations/Quizzes/QuizReviewConfiguration.cs). `ApplicationDbContext` applies it automatically.

- Name every table, column, key, foreign key, index and check constraint explicitly (see [database names](coding-conventions.md#database)).
- Reuse the entity's constants for lengths and checks.
- Give every foreign key a delete behaviour.
- Back every uniqueness rule with a `ux_` index. Add an `ix_` index for every list filter plus sort order (`quiz_id, created_at`).

**Repository.** Create `QuizMate.Infrastructure/Repositories/<Area>/<Entity>Repository.cs`. Copy [QuizReviewRepository](../../backend/QuizMate.Infrastructure/Repositories/Quizzes/QuizReviewRepository.cs).

```csharp
public sealed class QuizReviewRepository(IDbFactory dbFactory)
    : Repository<QuizReview>(dbFactory), IQuizReviewRepository
{
    public IQueryable<QuizReview> GetQueryByQuiz(int quizId) => GetQuery(review => review.QuizId == quizId);
}
```

`AddRepositories()` (called by `AddPersistence` / `AddInfrastructure`) registers it by scanning. Do not add it to `Program.cs`. `ReferenceLayoutTests.RepositoryInterfaces_HaveExactlyOneImplementation` checks the registration.

**Migration.** Check the connection string before running any EF command. Use a local or test database, never a shared one. From the repository root:

```bash
dotnet ef migrations add Add<Feature> --project backend/QuizMate.Infrastructure --startup-project backend/QuizMate.Infrastructure
```

Open the generated migration and snapshot diff. It must contain only your feature's tables, keys and indexes. If it touches anything else, the model and the snapshot had drifted: stop and resolve that separately.

## Step 5. Contracts: requests and responses

Create `QuizMate.Contracts/<Feature>/Requests/<Verb><Entity>Request.cs` and `QuizMate.Contracts/<Feature>/Responses/<Entity>Response.cs`. Copy [SubmitQuizReviewRequest](../../backend/QuizMate.Contracts/QuizReviews/Requests/SubmitQuizReviewRequest.cs) and [QuizReviewResponse](../../backend/QuizMate.Contracts/QuizReviews/Responses/QuizReviewResponse.cs).

- One request per operation, even when two look alike today (`SubmitQuizReviewRequest`, `UpdateQuizReviewRequest`).
- Validate shape with DataAnnotations (`[Range]`, `[MaxLength]`, `[Required]`). Apply business rules in the use case and domain.
- Lists take `PagingRequest` (or a class derived from it that adds filters) and return `PagingResult<T>`.
- Responses are flat data. Return the IDs a client needs to link (`QuizId`, `AuthorId`) and display fields it would otherwise fetch (`AuthorDisplayName`).

## Step 6. Response projections

Define `GetSelection()` on the response DTO in Contracts when it is mapped in SQL. Copy [QuizReviewResponse](../../backend/QuizMate.Contracts/QuizReviews/Responses/QuizReviewResponse.cs).

```csharp
private static readonly Expression<Func<QuizReview, QuizReviewResponse>> Selection = review => new QuizReviewResponse
{
    Id = review.Id,
    AuthorDisplayName = review.Author.DisplayName,
};

public static Expression<Func<QuizReview, QuizReviewResponse>> GetSelection() => Selection;
```

Pass the expression returned by `GetSelection()` directly to `Select` so EF translates it to SQL. Reuse the projection across reads that return the same DTO. Keep authorization, filtering and query execution in Application. Add `.AsSplitQuery()` on queries that project multiple nested collections.

## Step 7. Application: commands

Create `QuizMate.Application/<Area>/Commands/<Feature>/<Entity>Commands.cs` and `<Entity>CommandService.cs`. Copy [QuizReviewCommands](../../backend/QuizMate.Application/Quizzes/Commands/QuizReviews/QuizReviewCommands.cs) and [QuizReviewCommandService](../../backend/QuizMate.Application/Quizzes/Commands/QuizReviews/QuizReviewCommandService.cs).

**Records and handlers.** One record and one handler per operation, in the same file. The handler forwards to one service method and contains no logic.

```csharp
public record SubmitQuizReviewCommand(int QuizId, SubmitQuizReviewRequest Request) : ICommand<int>;

internal sealed class SubmitQuizReviewCommandHandler
    : ICommandHandler<SubmitQuizReviewCommand, int>
{
    private readonly IQuizReviewCommandService _service;

    public SubmitQuizReviewCommandHandler(IQuizReviewCommandService service)
    {
        _service = service;
    }

    public Task<int> HandleAsync(SubmitQuizReviewCommand command, CancellationToken cancellationToken) =>
        _service.SubmitAsync(command.QuizId, command.Request, cancellationToken);
}
```

A command with no result implements `ICommand` and its handler returns `Unit.Value` (`DeleteQuizReviewCommandHandler`).

**Service.** Each method follows the same order:

1. **Load what the rules need, scoped by access.** Project to a private record when you only need a few values (`ReviewedQuiz`). Load the tracked entity when you will change it (`LoadForChangeAsync`).
2. **Check the rules in order: 404, then 403, then 409.** Check parent quiz visibility via `IQuizPermissionChecker` (`GetReadableQuery` or `EnsureCanReadAsync`). A caller who cannot read the parent gets 404 for everything below it.
3. **Change state through the entity** (`QuizReview.Submit`, `review.Update`, `review.Delete`).
4. **Stage and save once:** `repository.Add`/`Remove` (tracked changes need nothing), then `unitOfWork.SaveChangesAsync`.
5. **Return the saved ID by default.** Include committed fields directly from the entity when the caller needs them immediately. Use the scoped GET endpoint when the caller needs full details.

Dependencies come through the constructor: repositories, shared `IFeatureService` helpers (such as `IQuizPermissionChecker`), `IUnitOfWork` (`QuizMate.Domain.Common`), `ICurrentUser`, `TimeProvider`. Take the caller from `ICurrentUser`, never from the request.

Define an interface for the command service next to its implementation, such as `IQuizReviewCommandService : IFeatureService`. The service implements that interface and the handler injects it. `AddApplication()` registers the implementation as scoped under the feature service interface.

## Step 8. Application: queries

Create `QuizMate.Application/<Area>/Queries/<Feature>/<Entity>Queries.cs` and `<Entity>QueryService.cs`. Copy [QuizReviewQueries](../../backend/QuizMate.Application/Quizzes/Queries/QuizReviews/QuizReviewQueries.cs) and [QuizReviewQueryService](../../backend/QuizMate.Application/Quizzes/Queries/QuizReviews/QuizReviewQueryService.cs).

```csharp
public async Task<PagingResult<QuizReviewResponse>> ListAsync(int quizId, PagingRequest request, CancellationToken cancellationToken)
{
    await _quizPermissions.EnsureCanReadAsync(quizId, cancellationToken);

    return await _quizReviewRepository.GetQueryByQuiz(quizId)
        .OrderByDescending(review => review.CreatedAt)
        .ThenByDescending(review => review.Id)          // a unique tie-breaker keeps pages stable
        .Select(QuizReviewResponse.GetSelection())
        .ToPagingResultAsync(request, cancellationToken);
}
```

Rules:

- Apply access checks first in the feature service via `IQuizPermissionChecker` (or the same visibility rule on the query), matching the command side.
- Filter, order, aggregate and page in SQL. Order before `Select`, and always end the order with a unique key.
- Aggregate in the database (`GroupBy` + `ToDictionaryAsync` in `GetSummaryAsync`), then shape the result in memory.
- Never inject `IUnitOfWork`. `ReferenceLayoutTests.QueryServices_DoNotDependOnTheUnitOfWork` checks it.

Define a query service interface that extends `IFeatureService` and inject it into the query handlers.

## Step 9. Application: domain event handler (if you added an event)

Create `QuizMate.Application/DomainEventHandlers/<Event>Handler.cs`. Copy [ResultSubmittedDomainEventHandler](../../backend/QuizMate.Application/DomainEventHandlers/ResultSubmittedDomainEventHandler.cs).

```csharp
internal sealed class ResultSubmittedDomainEventHandler : IDomainEventHandler<ResultSubmittedDomainEvent>
{
    private readonly IBackgroundJobManager? _backgroundJobManager;

    public ResultSubmittedDomainEventHandler(IBackgroundJobManager? backgroundJobManager = null)
    {
        _backgroundJobManager = backgroundJobManager;
    }

    public Task HandleAsync(ResultSubmittedDomainEvent domainEvent, CancellationToken cancellationToken)
    {
        _backgroundJobManager?.Enqueue<UpdateQuizLeaderboardJob>(
            job => job.ExecuteAsync(domainEvent.QuizId, domainEvent.UserId, CancellationToken.None));
        return Task.CompletedTask;
    }
}
```

How it runs:

- The unit of work sees events on tracked entities and runs the save in a transaction: save, dispatch, save again, then commit. A failure anywhere rolls everything back.
- Handlers change tracked entities or enqueue jobs via `IBackgroundJobManager` and **never save**.
- Events raised by a handler are dispatched in the next round, up to five rounds.
- Handlers are found by scanning. Nothing to register.

Rules:

- **Do not store derived columns.** Compute derived values in queries or cache them in rebuildable Redis keys ([ADR 0005](../adr/0005-derived-values-and-rebuildable-caches.md)).
- **No direct outbound I/O** (HTTP, Redis, image storage, SignalR) inside a domain event handler. It would run inside the database transaction and could not be rolled back. Enqueue a Hangfire job via `IBackgroundJobManager` (`TransactionalJobFlushInterceptor` holds it until commit and deletes it on rollback), or run the I/O in the service after `SaveChangesAsync` returns.

### Background jobs, Redis stores, and realtime pushes

When a feature needs asynchronous work, cached rankings, or live updates (see [Quiz Leaderboard](reference-implementation.md#quiz-leaderboard-crossing-the-transaction-boundary)):

- **Background jobs:** Derive from `BaseJob` in `Application/<Area>/Jobs/`. Inject the job's dependencies via constructor, pass small ID arguments to `ExecuteAsync(..., CancellationToken cancellationToken)`, log and rethrow unexpected failures so Hangfire retries, and mark recurring jobs with `[AutomaticRetry(Attempts = 0)]` and `[DisableConcurrentExecution]` before registering them in `Infrastructure/Hangfire/Bootstrapper.cs`.
- **Redis stores:** Define the port interface in `Application/<Area>/` (e.g. `ILeaderboardStore`), build keys exclusively through `CacheKeyHelper` from `CacheConst.RedisCacheKeys`, set expirations on cached keys, and implement atomic replacements (`tempKey` + `RENAME`) and `SET NX` rebuild locks so caches remain disposable and self-healing.
- **Realtime pushes:** Implement a dedicated `<Feature>RealtimePusher` in `Application/<Area>/Realtime/` backed by `IWebSocketConnectionStore` and `IWebSocketService`, adding new `WebSocketEnum.ActionType` and `MessageContentType` values without renumbering existing entries. Never inject `ICurrentUser` into a pusher invoked from a background job, and swallow/log transport send failures so a disconnected client does not fail a job or committed request.

## Step 10. Api: controller

Create `QuizMate.Api/Controllers/<Entity>Controller.cs`. Copy [QuizReviewController](../../backend/QuizMate.Api/Controllers/QuizReviewController.cs).

```csharp
[ApiController]
[Route("api/quizzes/{quizId:int}/reviews")]
[Authorize]
public sealed class QuizReviewController(ICommandDispatcher commandDispatcher, IQueryDispatcher queryDispatcher) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public Task<PagingResult<QuizReviewResponse>> GetReviews([FromRoute] int quizId, [FromQuery] PagingRequest request, CancellationToken cancellationToken) =>
        queryDispatcher.QueryAsync(new GetQuizReviewsQuery(quizId, request), cancellationToken);
}
```

Rules:

- Inject only the dispatchers (and `ILogger<T>` if needed). `LayerTests.ControllersAndHubs_InjectOnlyDispatchers` checks it.
- `[Authorize]` on the class. Open individual reads with `[AllowAnonymous]`. Use `[Authorize(Roles = "Admin")]` only when the whole action is admin-only. Mixed rules ("author or admin") belong in the service.
- Each action builds one message and returns the dispatcher's result. Return the response type directly. Use `ActionResult<T>` only for `201` and `204`.
- Pass `CancellationToken` through.

## Step 11. Integration tests

Create `QuizMate.IntegrationTests/Tests/<Entity>Tests.cs`. Copy [QuizReviewTests](../../backend/QuizMate.IntegrationTests/Tests/QuizReviewTests.cs).

Cover at least:

| Region | Cases |
| --- | --- |
| Happy cases | Each endpoint's success, with the response body **and** the persisted effect. Every side effect of a domain event or background job (`QuizLeaderboard`). Admin paths. Paging order |
| Failure cases | Anonymous write → 401. Each 403 rule. Each 404 path, including a parent the caller cannot read and a child under the wrong parent. Each 409 rule, plus a concurrent duplicate. Concurrency for any row lock. Cascades from deleting the parent |
| Validation cases | Each DataAnnotation boundary, asserting the `errors` key. Paging bounds |

Use typed Contracts DTOs for bodies, a fresh `ApplicationDbContext` scope for persisted state, and API calls (not inserts) for setup.

For each write endpoint, check off this matrix; a case that cannot happen is named as such in the PR:

| Case | Assert |
| --- | --- |
| Success | Status and response shape (keys, not only values) |
| Not the owner | 403, or 404 when the resource is hidden from the caller |
| Missing role or permission | 403 |
| Not found | 404 for the resource and for its parent |
| Invalid input | 400 with the `errors` key of each DataAnnotation |
| Side effect | The persisted change, each domain event's effect, the realtime message and the enqueued job |
| Race | Duplicate or concurrent request: 409 from a `ux_` index, a row lock or the `xmin` row version |

`PlumbingTests.ApiHost_ResolvesEveryHandlerAndJob` already proves the new handlers and jobs resolve; no per-feature test is needed for that.

## Step 12. Run the checks

When asked to verify, build and run both test projects (see the [README](../../README.md) for the Docker command):

```bash
dotnet test backend/QuizMate.ArchitectureTests
```

```bash
dotnet test backend/QuizMate.IntegrationTests
```

Report which checks ran and their results.

## Checklist

- [ ] Area, feature, entity, routes, access rules, invariants and races written down (step 0)
- [ ] Entity derives from `Entity` / `AuditEntity` / `FullAuditEntity`, unsealed with `protected` parameterless ctor, `virtual` navigations, private setters, factory and behaviour methods, invariants throw `BadRequestException`
- [ ] Domain event only if another aggregate reacts; record of IDs; raised only when the fact is true
- [ ] Repository interface extends `IRepository<T>`; child lookups scoped by parent; no save methods
- [ ] Configuration names every database object; `ux_` index per uniqueness rule; delete behaviour per FK
- [ ] Migration contains only this feature's objects, generated against a local or test database
- [ ] One request DTO per operation with DataAnnotations; response DTOs flat
- [ ] Read DTOs expose an EF-translatable `GetSelection()` for shared query projections
- [ ] Commands contain records and forwarding handlers. The service loads only the facts needed to apply the rules, changes and saves the entity, and returns the saved ID or fields the caller needs immediately
- [ ] Query service: access check first, SQL ordering with a unique tie-breaker, no `IUnitOfWork`
- [ ] Domain event handler recomputes, locks if concurrent, never saves, no outbound I/O
- [ ] A row that several requests or a job change at once has the `xmin` row version (or a row lock)
- [ ] An endpoint that is costly (outbound paid call) or guessable (credentials, codes) has a `RateLimitPolicy`
- [ ] Outbound calls go through a typed `HttpClient`; a call to our own services is signed (`QuizAiServiceHmacHandler`)
- [ ] A recurring job has `[AutomaticRetry(Attempts = 0)]` and `[DisableConcurrentExecution]` and is idempotent
- [ ] Each service implements its own interface extending `IFeatureService`, and handlers inject that interface
- [ ] Controller injects only dispatchers; class-level `[Authorize]`; `201` with `CreatedAtAction`; `204` for delete
- [ ] Integration tests cover happy, failure (401/403/404/409, concurrency, cascade) and validation cases with typed DTOs
- [ ] Architecture and integration tests pass
- [ ] Existing routes, response shapes and frontend callers unchanged, or each change named

## Anti-patterns

| Do not | Instead | Why |
| --- | --- | --- |
| Put rules in the controller or handler | Put them in the feature service | One place to read the use case |
| Inject `IUnitOfWork` to reach a repository (`unitOfWork.QuizRepository`) | Inject the repository interface | The unit of work owns the commit, not lookup |
| Call `SaveChangesAsync` in a repository or event handler | Save once in the command service | One commit boundary per use case |
| Call another feature's service or handler directly (as `ResultService` once called `QuizCompletedHandler`) | Raise a domain event | Features stay independent, and the reaction joins the transaction |
| Set entity properties from a service | Call a behaviour method | Invariants hold for every caller |
| Load entities and map them in memory for a read | Project with an `Expression` | Fewer columns, no tracking, one round trip |
| Return 403 for a parent the caller cannot see | Return 404 | Does not reveal that private resources exist |
| Count or check uniqueness only in code | Back it with a `ux_` index | Concurrent requests pass the code check together |
| Increment a cached aggregate (`Rating += ...`) | Recompute it under a row lock | Correct after any failure or race |
| Add a generic CRUD service, a pipeline behaviour, a mapper library or a base controller | Write the explicit code | Patterns earn their place by removing real duplication |
| Copy a legacy pattern because the neighbouring file uses it | Follow this guide and leave the neighbour as it is | Mixing styles in new code makes the migration harder |

## Allowed deviations

Deviate only for these reasons, and say so in a comment or the pull request.

| Deviation | When |
| --- | --- |
| No domain event | Nothing outside the entity reacts to the change |
| No query side | The feature has no reads of its own |
| No projection file | Only one method returns the response |
| `ExecuteTransactionAsync` around several saves | A later step needs a database-generated value from an earlier save |
| `[Authorize(Roles = "Admin")]` on an action | The whole action is admin-only |
| A legacy route or response shape | An existing frontend caller depends on it |
| Raw SQL in a repository (`FromSql`) | EF cannot express it (row locks). Use interpolated `FromSql`, never string concatenation |
| A row lock | Concurrent requests read-modify-write the same row |
