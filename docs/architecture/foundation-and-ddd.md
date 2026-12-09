# Foundation & Pragmatic DDD Architecture

This guide documents the shared backend foundation, Unit of Work lifecycle, repository conventions, partial entity organization, lazy loading, and Pragmatic DDD rules in QuizMate.

## 1. Foundation Decisions

| Component | Reference Pattern | Decision | QuizMate Implementation & Rationale |
| --- | --- | --- | --- |
| Base entity & aggregate root | `ELDesk.Shared.Domain/Entities/Base/EntityBase.cs`, `Entity.cs`, `AggregateRoot.cs` | **Adapt** | `IEntityBase`, `EntityBase`, `Entity<TKey>`, `Entity`, `IAggregateRoot` in `QuizMate.Domain/Common/`. Removed multi-tenant (`TenantId`), Mongo audit logs, integration-event lists, and `Activator.CreateInstance` helper (`New<T>`); kept `AddDomainEvent`/`RemoveDomainEvent` `protected` on `EntityBase`. |
| Domain events | `EntityBase` event list + `UnitOfWorkBase.SaveChangesAsync` (`BusinessWorkflow.Partial.cs`) | **Adapt** | Kept QuizMate's in-house `IDomainEvent`/`IDomainEventHandler<T>`/`IDomainEventDispatcher` (no MediatR dependency) and QuizMate's atomic multi-round transactional dispatch inside `UnitOfWorkBase<TContext>`. |
| Value objects | None (C# records/models only; `dop/kb/architecture/domain-model.md`) | **Skip** | Continue using immutable C# `record`s such as `QuizDetails`, `QuestionDraft`, and `AnswerDraft`. |
| Auditable entities | `ELDesk.Shared.Domain/Entities/Base/AuditEntity.cs`, `UnitOfWorkBase.OnEntryAdded` / `OnEntryUpdated` | **Adapt** | `IAuditableEntity`, `IFullAuditableEntity`, `AuditEntity<TKey>`, `AuditEntity`, `FullAuditEntity<TKey>`, `FullAuditEntity` in `QuizMate.Domain/Common/` (`CreatedAt`/`UpdatedAt`) + `AuditSaveChangesInterceptor` using `TimeProvider` so both `IUnitOfWork` and Identity saves (`UserManager<AppUser>`) stamp timestamps. |
| Soft delete | `DeleteEntity.cs`, `DeleteAuditEntity.cs`, `RepositoryExtension.SoftRemove`, repo `GetQuery()` filter | **Skip (for now)** | QuizMate uses hard delete + cascade. When a feature requires restore/audit retention, add `IDeleteEntity` (`Deleted`, `Delete()`, `UnDelete()`) and filter `!Deleted` in that aggregate's repository `GetQuery()` override rather than global query filters. |
| Repository abstraction & base | `IEFCoreRepository.cs`, `IAsyncRepository.cs`, `EFCoreRepository.cs` | **Adapt** | `IRepository<TEntity>` in `QuizMate.Domain/Common/IRepository.cs` and concrete `Repository<TEntity>(IDbFactory)` in `QuizMate.Infrastructure/Repositories/Repository.cs`. Use the query returned by `AsSplitQuery()` and forward `CancellationToken` to `GetAsync`. Skipped synchronous query methods (`ISyncRepository`) and async wrappers around in-memory `Add`/`Update`/`Remove`. |
| Unit of Work & `DbFactory` | `ELDesk.Utilities.EFCore/IDbFactory.cs`, `DbFactory.cs`, `IUnitOfWorkBase.cs`, `UnitOfWorkBase.cs` | **Adapt** | Replaced QuizMate's old repository-locator `UnitOfWork` wrapper with `IDbFactory` / `DbFactory<TContext>`, `IUnitOfWork` in `QuizMate.Domain/Common/IUnitOfWork.cs` (zero EF Core reference), and `UnitOfWorkBase<TContext>` in `QuizMate.Infrastructure/Data/UnitOfWorkBase.cs`. Stripped legacy raw SQL/SP/LSN/Outbox/Tenant/Cache methods; kept `CreateExecutionStrategy()` + `IsolationLevel` + nested transaction reuse + `ux_*` unique-violation -> `ConflictException`. |
| Base `DbContext` chain | Multi-level context inheritance | **Skip** | Keep `ApplicationDbContext : IdentityDbContext<AppUser, IdentityRole<int>, int>` directly; audit stamping lives in `AuditSaveChangesInterceptor`. |
| EF configurations | `CustomAppSharedDbContext.ApplyConfigurationsFromAssembly`, `EntitiesConfig/` | **Adopt** | `ApplicationDbContext.OnModelCreating` calls `ApplyConfigurationsFromAssembly`. New entities use `IEntityTypeConfiguration<T>` under `Data/Configurations/<Area>/`. |
| EF Core interceptors | `AuditLogReleaseOnCommitInterceptor`, `TransactionalJobFlushInterceptor`, `ForUpdateQueryInterceptor` | **Adapt** | Adopted `SaveChangesInterceptor` pattern via `AuditSaveChangesInterceptor`. Skipped Hangfire/Mongo interceptors; kept `IQuizRepository.LockForUpdateAsync` (`FOR NO KEY UPDATE`) explicit. |
| Query extensions & paging | `ELDesk.Utilities.EFCore/Extensions/CollectionExtensions.cs`, `EFPagingResult.cs` | **Adopt** | Kept `QueryableExtensions.ToPagingResultAsync` (`QuizMate.Application/Common/QueryableExtensions.cs`) and `PagingRequest`/`PagingResult<T>`. Skipped reflection-based `Order(SortInfo)` in favor of type-safe switch sorting (`QuizQueryExtensions`). |
| Application service base | `SharedService`, `BaseService` | **Skip** | Keep explicit constructor injection on `*CommandService` and `*QueryService` so query services cannot accidentally inject `IUnitOfWork` and dependencies remain explicit. |
| Transaction management | `UnitOfWorkBase.ExecuteTransactionAsync` + `EnableRetryOnFailure` | **Adopt** | Enabled `EnableRetryOnFailure(3, 5s, null)` in `DependencyInjection.AddPersistence` and wrapped explicit transactions with `DbContext.Database.CreateExecutionStrategy()` in `UnitOfWorkBase<TContext>.ExecuteTransactionAsync`. |
| Exception & Result handling | `ExceptionMiddleware`, `DomainException`, `BadRequestException` | **Skip** | Kept ASP.NET Core 8 `ApiExceptionHandler` + RFC 7807 `ProblemDetails` + typed domain exceptions (`NotFoundException` 404, `ConflictException` 409, `ForbiddenException` 403, `BadRequestException` 400). No `Result<T>` monad. |
| DI extensions | `AddPostgreSqlEfDbContext<TContext>`, `AddUnitOfWorkBase`, `AddEFCoreRepositoties` | **Adapt** | Centralized persistence registration in `QuizMate.Infrastructure/DependencyInjection.cs` (`AddPersistence` + `AddRepositories`, invoked by `AddInfrastructure`). |
| Partial classes & Lazy loading | `BusinessWorkflow.cs` + `BusinessWorkflow.Partial.cs`, `UseLazyLoadingProxies()`, `virtual` navigations | **Adopt** | Enabled `UseLazyLoadingProxies()` (`Microsoft.EntityFrameworkCore.Proxies`); non-sealed entities with `protected` parameterless constructors and `virtual` navigations; partial split for rich aggregates (`Quiz`, `QuizReview`, `QuizSession`, `Result`). |
| Redis & distributed cache | `ELDesk.Shared.Infrastructure/Caching/` (`RedisSettings`, `CacheConst.RedisCacheKeys`, `CacheKeyHelper`, `CacheExpTime`), `Repositories/DistributedCacheRepository.cs`, `Caching/Service/WebSocketConnectionQueryService.cs`, Hub `WebSocketConnectionControlService.cs` | **Adapt** | Same base and names in `QuizMate.Infrastructure/Caching/`: static `RedisSettings` (`RedisSettings` section), key templates in `CacheConst.RedisCacheKeys` built only through `CacheKeyHelper`, one shared `IConnectionMultiplexer`, Redis `IDistributedCache` and `IDistributedCacheRepository` (interface in `Application/Abstractions/Caching`, JSON through System.Text.Json). `RedisWebSocketConnectionStore` owns connection registration, subscription lookup and disconnect cleanup. Added a SignalR Redis backplane on the same multiplexer, since QuizMate pushes through SignalR rather than an external WebSocket gateway. |
| Concurrency, job attributes, forwarded headers | `entity.Property<uint>("xmin").IsRowVersion()` (`ActionFlowRunConfiguration`), `[AutomaticRetry(Attempts = 0)]` + `[DisableConcurrentExecution(60)]` on `RecoverActionFlowRunsJob`, gateway `UseForwardedHeaders` | **Adapt** | `xmin` row version on `QuizSession` only (409 through `ApiExceptionHandler`, not 400); the same attributes on `CleanAbandonedQuizSessionsJob` (Application references `Hangfire.Core` for them only); `UseForwardedHeaders` in the API itself, trusting the single App Service hop. |
| Signed outbound calls, tracing, host resolution test | `AIClient.SetHmacSignature` + `AuthorizationHelper.GenerateHmacSignature` and `HmacAuthorizationFilter`; `AddDistributedSignorTracing`; `AutomationFlowHostTests.ApiHost_ResolvesEverySharedDomainEventHandler` | **Adapt** | Same headers and signature (`RequestHeader`, `AuthorizationHelper` in `QuizMate.Infrastructure/Http`), but signed in a `DelegatingHandler` over the exact body sent instead of a re-serialised object. OpenTelemetry over OTLP only when `Tracing:Url` is set, with stable 1.9 packages and Npgsql's built-in ActivitySource; no Redis/Hangfire instrumentation (prerelease only). `PlumbingTests.ApiHost_ResolvesEveryHandlerAndJob` resolves every command, query and domain event handler and every job. |
| Integration test foundation | `BusinessWorkflowWebApplicationFactory` | **Adopt** | `QuizMateApiFactory` + Testcontainers PostgreSQL and Redis + `PlumbingTests` covering Unit of Work, `DbFactory`, audit stamping, explicit loading, and lazy-loading proxies. |

---

## 2. Foundation Components & Responsibilities

### Domain Layer (`QuizMate.Domain/Common/`)

- `IEntityBase` ([IEntityBase.cs](../../backend/QuizMate.Domain/Common/IEntityBase.cs)): minimal contract (`GetDomainEvents()`, `ClearDomainEvents()`) so `UnitOfWorkBase<TContext>` can inspect and dispatch events from any entity regardless of key type.
- `EntityBase` ([EntityBase.cs](../../backend/QuizMate.Domain/Common/EntityBase.cs)): holds `_domainEvents`, `[NotMapped] [JsonIgnore] DomainEvents`, and `protected` `AddDomainEvent` / `RemoveDomainEvent`.
- `Entity<TKey>` and `Entity` ([Entity.cs](../../backend/QuizMate.Domain/Common/Entity.cs)): adds `public virtual TKey Id { get; protected set; }` (with `Entity : Entity<int>` as the default for PostgreSQL identity keys).
- `IAggregateRoot` ([IAggregateRoot.cs](../../backend/QuizMate.Domain/Common/IAggregateRoot.cs)): marker interface identifying aggregate roots (`Quiz`, `QuizReview`, `QuizSession`, `Result`, `Category`, `SavedQuiz`).
- `IAuditableEntity`, `IFullAuditableEntity`, `AuditEntity`, `FullAuditEntity` ([IAuditableEntity.cs](../../backend/QuizMate.Domain/Common/IAuditableEntity.cs), [AuditEntity.cs](../../backend/QuizMate.Domain/Common/AuditEntity.cs)): encapsulates `CreatedAt` and optional `UpdatedAt` with `protected set` and `SetCreatedAt` / `SetUpdatedAt` methods.
- `IRepository<TEntity>` ([IRepository.cs](../../backend/QuizMate.Domain/Common/IRepository.cs)): base data-access contract constrained to `class, IEntityBase`.
- `IUnitOfWork` ([IUnitOfWork.cs](../../backend/QuizMate.Domain/Common/IUnitOfWork.cs)): commit and transaction boundary (`SaveChangesAsync`, `ExecuteTransactionAsync`, generic `Repository<TEntity>()`). Zero EF Core dependencies and **zero entity-specific repository properties** (enforced by `ReferenceLayoutTests.UnitOfWork_DoesNotExposeRepositoryProperties`).

### Infrastructure Layer (`QuizMate.Infrastructure/`)

- `IDbFactory` / `IDbFactory<TContext>` & `DbFactory<TContext>` ([IDbFactory.cs](../../backend/QuizMate.Infrastructure/Data/IDbFactory.cs), [DbFactory.cs](../../backend/QuizMate.Infrastructure/Data/DbFactory.cs)): adapted from `ELDesk.Utilities.EFCore/DbFactory.cs`. Lazily resolves the single scoped `ApplicationDbContext` from DI for both `UnitOfWorkBase<TContext>` and every repository without owning disposal (DI disposes the scoped `DbContext`).
- `UnitOfWorkBase<TContext>` ([UnitOfWorkBase.cs](../../backend/QuizMate.Infrastructure/Data/UnitOfWorkBase.cs)): adapted from `ELDesk.Shared.Infrastructure/UnitOfWorkBase.cs`.
- `Repository<TEntity>` ([Repository.cs](../../backend/QuizMate.Infrastructure/Repositories/Repository.cs)): concrete open-generic implementation of `IRepository<TEntity>` backed by `IDbFactory`.
- `Entity Configurations` (`Data/Configurations/`): per-entity `IEntityTypeConfiguration<T>` classes scanned via `ApplyConfigurationsFromAssembly`, including explicit `ValueComparer<List<string>>` on value-converted collections (`QuizConfiguration`).
- [CaseInsensitiveSqlTranslatingExpressionVisitorFactory.cs](../../backend/QuizMate.Infrastructure/Data/Translators/CaseInsensitiveSqlTranslatingExpressionVisitorFactory.cs) delegates string searches to the [translator](../../backend/QuizMate.Infrastructure/Data/Translators/CaseInsensitiveMethodCallTranslator.cs), which uses PostgreSQL `ILIKE` and escapes wildcard characters.
- `AuditSaveChangesInterceptor` ([AuditSaveChangesInterceptor.cs](../../backend/QuizMate.Infrastructure/Data/Interceptors/AuditSaveChangesInterceptor.cs)): stamps `CreatedAt` (when `default`) and `UpdatedAt` using the injected `TimeProvider` on every `SaveChanges` / `SaveChangesAsync`.
- `DependencyInjection.AddPersistence` ([DependencyInjection.cs](../../backend/QuizMate.Infrastructure/DependencyInjection.cs)): registers `AuditSaveChangesInterceptor`, `ApplicationDbContext` (`UseLazyLoadingProxies()`, `EnableRetryOnFailure`, and `CaseInsensitiveSqlTranslatingExpressionVisitorFactory`), `DbFactory<ApplicationDbContext>` (shared across `IDbFactory<ApplicationDbContext>` and `IDbFactory`), `IUnitOfWork -> UnitOfWorkBase<ApplicationDbContext>`, open-generic `IRepository<> -> Repository<>`, and scanned concrete repositories.

---

## 3. Unit of Work Lifecycle & Usage Conventions

### Dependency Injection Lifetime & Single-Context Guarantee

All persistence services (`ApplicationDbContext`, `DbFactory<ApplicationDbContext>`, `IDbFactory`, `IDbFactory<ApplicationDbContext>`, `UnitOfWorkBase<ApplicationDbContext>`, `IUnitOfWork`, `IRepository<>`, and every specialized repository) are registered as **Scoped** per HTTP request / SignalR invocation / test scope.

`DbFactory<ApplicationDbContext>` is registered once and forwarded to both `IDbFactory<ApplicationDbContext>` and `IDbFactory`:

```csharp
services.AddScoped<DbFactory<ApplicationDbContext>>();
services.AddScoped<IDbFactory<ApplicationDbContext>>(sp => sp.GetRequiredService<DbFactory<ApplicationDbContext>>());
services.AddScoped<IDbFactory>(sp => sp.GetRequiredService<DbFactory<ApplicationDbContext>>());

services.AddScoped<IUnitOfWork, UnitOfWorkBase<ApplicationDbContext>>();
services.AddScoped(typeof(IRepository<>), typeof(Repository<>));
```

Because `UnitOfWorkBase<ApplicationDbContext>` and every `Repository<TEntity>` read from the same `DbFactory<ApplicationDbContext>`, changes staged through any specialized repository (e.g., `IQuizReviewRepository`) or `unitOfWork.Repository<TEntity>()` share one EF Core `ChangeTracker` and commit together.

### SaveChangesAsync & Domain Event Dispatching

1. **Simple save (no pending domain events):** `UnitOfWorkBase.SaveChangesAsync` executes `DbContext.SaveChangesAsync` directly (EF Core wraps single-save batches in an implicit transaction) and translates `ux_*` PostgreSQL unique constraint violations (`23505`) into `ConflictException` (409).
2. **Save with domain events:** When any tracked `IEntityBase` has domain events, `SaveChangesAsync` automatically runs inside `ExecuteTransactionAsync`:
   - Snapshots tracked entities carrying domain events **before** `SaveChangesAsync` (preserving events on deleted entities that EF detaches after save, and keeping events intact if `EnableRetryOnFailure` retries a transient error).
   - Saves changes so generated primary keys exist.
   - Clears and dispatches each `IDomainEvent` via `IDomainEventDispatcher` inside the same transaction.
   - Loops (up to `MaxDomainEventRounds = 5`) to persist changes made by domain event handlers before committing.

### Explicit Transactions (`ExecuteTransactionAsync`)

Use `unitOfWork.ExecuteTransactionAsync` when a single use case needs **multiple `SaveChangesAsync` calls** (for example, to obtain a database-generated ID before a second step, or to combine EF tracked saves with `ExecuteUpdateAsync`):

```csharp
await unitOfWork.ExecuteTransactionAsync(async ct =>
{
    orderRepository.Add(order);
    await unitOfWork.SaveChangesAsync(ct);          // the database generates order.Id
    await stockRepository.ReserveAsync(order.Id, ct); // a second step that needs it
}, cancellationToken: cancellationToken);
```

No feature needs this today. A reaction in another aggregate is a domain event instead: `SaveChangesAsync` opens the transaction itself when an entity raised one (see `ResultCommandService.SubmitAsync` and `QuizCompletedDomainEvent`).

Rules:
- **Never call `DbContext.Database.BeginTransactionAsync` directly** — `EnableRetryOnFailure` rejects manual transactions outside `CreateExecutionStrategy()`, which `UnitOfWorkBase.ExecuteTransactionAsync` already wraps.
- **Keep external I/O out of `ExecuteTransactionAsync`** — transient retries may re-execute the delegate; perform SignalR broadcasts, HTTP calls, or blob deletions after commit.
- **Explicit save inside the delegate:** `ExecuteTransactionAsync` manages the transaction boundary (`Begin`/`Commit`/`Rollback`), not an implicit trailing save; call `await unitOfWork.SaveChangesAsync(ct)` explicitly inside the lambda whenever tracked changes must be flushed.
- **Nested calls reuse the active transaction:** if `DbContext.Database.CurrentTransaction != null`, `ExecuteTransactionAsync` invokes the delegate in the active transaction and lets the outer scope commit or roll back.

### Service Injection Rules

- **Command services** inject only the repository interfaces they need plus `IUnitOfWork` (e.g. `QuizReviewCommandService(IQuizReviewRepository, IQuizRepository, IUnitOfWork, ICurrentUser, TimeProvider)`).
- **Query services** inject repositories only — never `IUnitOfWork` (`ReferenceLayoutTests.QueryServices_DoNotDependOnTheUnitOfWork`).
- **Generic repository fallback:** When an operation only needs basic CRUD/querying on an entity without custom repository methods (such as a child entity in an administrative cleanup), inject `IRepository<TEntity>` or call `unitOfWork.Repository<TEntity>()`.

---

## 4. Repository & Data Access Conventions

QuizMate uses an EF Core repository as the starting point for query composition.

1. **Generic `IRepository<TEntity>` provides EF Core essentials without hiding EF:**
   - Query composition: `GetQuery()` and `GetQuery(predicate)` return `IQueryable<TEntity>` so services compose filtering, sorting, paging (`ToPagingResultAsync`), and `.Select(...)` projections without creating a custom repository method per filter combination.
   - Single & list loads: `GetAsync`, `GetWithIncludeAsync(..., asSplitQuery: ...)`, `GetListAsync`, `GetAllAsync`, `AnyAsync`.
   - Change staging (never saving): `Add`, `AddRange`, `Update`, `UpdateRange`, `Remove`, `RemoveRange`.
   - Explicit loading & filtered child queries: `LoadReferenceAsync`, `LoadCollectionAsync`, `QueryCollection`.
2. **Specialized repositories (`IQuizReviewRepository`, `IQuizRepository`, etc.) extend `IRepository<TEntity>`** for:
   - Reusable domain-scoped predicates (`GetQueryByQuiz(int quizId)`, `FindByQuizAsync(int quizId, int id, ...)`).
   - Domain-specific aggregates (`GetAverageRatingAsync`).
   - Database-specific optimizations (`LockForUpdateAsync` using `FOR NO KEY UPDATE`, `IncrementCompletionsAsync` using `ExecuteUpdateAsync`, `RemoveWithDependentsAsync`).
3. **Tracking & splitting discipline:**
   - Projection reads (`.Select(QuizReviewResponse.GetSelection())`) do not materialize tracked entities.
   - Direct entity reads that do not intend to mutate should append `.AsNoTracking()` on `GetQuery()`.
   - Multi-collection includes and multi-collection projections (`QuizRepository.GetWithQuestionsAsync`, `QuizQueryService`, `ResultQueryService`) must use `.AsSplitQuery()` to avoid Cartesian explosion.
   - Writes load tracked entities through `GetQuery(...)`, `GetAsync(...)`, `GetWithIncludeAsync(...)`, or specialized `Find...` methods.

---

## 5. Domain Entity Structure & Partial Class Conventions

### Entity Base & Encapsulation

- Aggregate roots derive from `Entity`, `AuditEntity`, or `FullAuditEntity` and implement `IAggregateRoot`.
- Child entities owned by an aggregate derive from `Entity` (or `AuditEntity` if they need `CreatedAt`).
- Every domain property uses `private set` (or `protected set` on `virtual` navigations and base audit properties). Public property setters are forbidden on `EntityBase` subclasses (`ReferenceLayoutTests.Entities_ChangeStateOnlyThroughBehaviourMethods`).
- Create entities via static factory methods named for the business act (`QuizReview.Submit`, `Quiz.Create`, `QuizSession.Create`, `Result.Submit`, `SavedQuiz.Create`), and mutate via business behaviour methods (`Update`, `Delete`, `Start`, `AdvanceQuestion`, `ReplaceQuestions`).
- Throw `BadRequestException` (400) or `ConflictException` (409) / `ForbiddenException` (403) when entity invariants or state transitions fail.

### Partial Class Convention

Rich domain entities use partial classes.

- **`<Entity>.cs`**: schema/structural definition only — `protected <Entity>() { }` parameterless constructor, constants, scalar properties (`private set`), and `virtual` navigation properties (`protected set`).
- **`<Entity>.Partial.cs`** (or `<Entity>.<Concern>.cs` when a single entity has distinct large sub-domains): static factory methods, domain behaviour methods, invariant validation, domain event raising, and predicate helpers (`IsAuthoredBy`).

**When to split vs keep single-file:**
- **Split** entities with meaningful state machines, factories, or multiple behaviour methods (`QuizReview`, `Quiz`, `QuizSession`, `Result`).
- **Keep single-file** small entities with minimal behaviour (`Category`, `Question`, `Answer`, `ResultAnswer`, `SavedQuiz`, `QuizSessionParticipant`, `QuizSessionAnswer`).

Real QuizMate example ([QuizReview.cs](../../backend/QuizMate.Domain/Quizzes/Entities/QuizReview.cs) + [QuizReview.Partial.cs](../../backend/QuizMate.Domain/Quizzes/Entities/QuizReview.Partial.cs)):

```csharp
// QuizReview.cs — structural definition & navigations
public partial class QuizReview : FullAuditEntity, IAggregateRoot
{
    public const int MinRating = 1;
    public const int MaxRating = 5;
    public const int CommentMaxLength = 1000;

    protected QuizReview() { }

    public int QuizId { get; private set; }
    public int AuthorId { get; private set; }
    public int Rating { get; private set; }
    public string? Comment { get; private set; }

    public virtual AppUser Author { get; protected set; } = null!;
}
```

```csharp
// QuizReview.Partial.cs — factories, invariants, domain events
public partial class QuizReview
{
    public static QuizReview Submit(int quizId, int authorId, int rating, string? comment, DateTime submittedAt)
    {
        var review = new QuizReview { QuizId = quizId, AuthorId = authorId };
        review.SetCreatedAt(submittedAt);
        review.SetContent(rating, comment);
        review.AddDomainEvent(new QuizReviewChangedDomainEvent(quizId));
        return review;
    }
    ...
}
```

---

## 6. Lazy Loading & Navigation Property Conventions

EF Core lazy-loading proxies (`Microsoft.EntityFrameworkCore.Proxies`) are enabled globally in `DependencyInjection.AddPersistence` (`options.UseLazyLoadingProxies()`) and `DesignTimeDbContextFactory`.

### Mandatory Entity Rules (Enforced by `ReferenceLayoutTests.Entities_SupportLazyLoadingProxies`)

1. Entities must **not** be `sealed` (EF proxies generate runtime subclasses).
2. Entities must declare a `public` or `protected` parameterless constructor (`protected QuizReview() { }`).
3. Every mapped navigation property (reference or collection) must have a `virtual` getter and `protected set`.

### Choosing the Right Loading Strategy

Lazy loading is a **safety net for isolated tracked entity navigation**, never the default loading mechanism:

| Scenario | Recommended Strategy | Why |
| --- | --- | --- |
| Read endpoints / lists / responses | **SQL Projection** (`GetQuery().Select(QuizReviewResponse.GetSelection())`) | Loads only required columns, zero tracking overhead, zero lazy-loading queries, immune to circular graphs. |
| Write use case needing parent + children (e.g. `Quiz` + `Questions` + `Answers`) | **Eager loading** (`Include` / `ThenInclude` / `GetWithIncludeAsync`) | Fetches the needed graph in 1 query (or `asSplitQuery: true` for multiple collections) without N+1. |
| Large collection where only a subset is needed | **Filtered `Include`** or **`IRepository<T>.QueryCollection`** | Avoids loading the entire child collection into memory. |
| Conditional navigation after loading an entity | **Explicit loading** (`LoadReferenceAsync` / `LoadCollectionAsync`) | Makes the database round trip explicit and async with `CancellationToken`. |
| Rare fallback on a single tracked entity inside an active `DbContext` scope | **Lazy loading** (`virtual` navigation) | Convenient when a conditional write path occasionally touches a single reference, provided it is not inside a loop. |

### Pitfalls to Guard Against

- **Never return entities from API controllers or services:** always map/project to `QuizMate.Contracts` DTOs inside the service so JSON serialization (`System.Text.Json`) never triggers lazy-loading queries or hits circular references (`Quiz` <-> `Question` <-> `Answer`).
- **Never access navigation properties in loops** without `Include` or projection — lazy loading inside `foreach` creates N+1 queries.
- **Never access navigation properties after the DI scope / `DbContext` is disposed** or on `AsNoTracking()` entities (proxies only lazy-load while attached to a live `DbContext`).

---

## 7. Pragmatic DDD & Aggregate Boundaries

Aggregate boundaries protect **business consistency**, not artificially restrict efficient SQL access:

### Read Operations

- Queries may freely query across aggregates or directly against child tables using `GetQuery()`, `.Select(...)` projections, `GroupBy`, `AsNoTracking()`, and `ToPagingResultAsync` without materializing aggregate roots.
- Example: `QuizReviewQueryService.GetSummaryAsync` aggregates ratings directly in SQL via `quizReviewRepository.GetQueryByQuiz(quizId).GroupBy(...)` and `QuizReviewQueryService.ListAsync` projects `review.Author.DisplayName` directly in SQL without loading `Quiz` or `AppUser` entities.

### Write Operations

- **Invariant-preserving writes:** When an operation checks rules spanning an aggregate and its children (e.g., `Quiz.ReplaceQuestions`, `Result.Submit`, `QuizSession.AdvanceQuestion`), load the required graph (`GetWithQuestionsAsync`, `GetLiveAsync`) and mutate through the aggregate's behaviour methods inside `IUnitOfWork`.
- **Allowed pragmatic deviations:**
  - **Direct child or sibling queries / targeted updates:** `IQuizRepository.IncrementCompletionsAsync` uses `ExecuteUpdateAsync` for atomic counter increments; `IQuizRepository.RemoveWithDependentsAsync` deletes dependent rows efficiently in one unit of work; `IQuizSessionRepository.GetParticipantAsync` loads a `QuizSessionParticipant` directly during high-frequency SignalR answer handling.
  - **Direct repository access for child-scoped resources:** `QuizReview` implements `IAggregateRoot` and has `IQuizReviewRepository` scoped by `quizId` (`FindByQuizAsync`), updating `Quiz.Rating` asynchronously in-transaction via `QuizReviewChangedDomainEvent` + `LockForUpdateAsync` (`FOR NO KEY UPDATE`) instead of loading the entire `Quiz` and all its questions/reviews on every review write.
- **Non-negotiable write guardrails:** Any direct child write or targeted update MUST still enforce ownership/access checks, state invariants, transactional consistency (`IUnitOfWork.SaveChangesAsync` / `ExecuteTransactionAsync`), concurrency locks/unique indexes where races exist, and domain events when another aggregate depends on the change.

---

## 8. Common Anti-Patterns & Performance Pitfalls

| Anti-Pattern | Problem | Correct Approach |
| --- | --- | --- |
| Calling `unitOfWork.XRepository` | Turns `IUnitOfWork` into a service locator and hides dependencies | Inject `IXRepository` directly into the command/query service constructor |
| Lazy-loading inside a `foreach` loop | Causes N+1 round trips | Use `Select` projection or `Include` / `ThenInclude` |
| Returning domain entities from endpoints | Triggers serialization-time lazy loads and circular-reference crashes | Always project or map to flat `QuizMate.Contracts` DTOs |
| Calling `DbContext.Database.BeginTransactionAsync` manually | Throws `InvalidOperationException` when `EnableRetryOnFailure` is active | Use `IUnitOfWork.ExecuteTransactionAsync` |
| Performing HTTP / SignalR / S3 calls inside `ExecuteTransactionAsync` | Retries on transient failures duplicate outbound side effects | Commit first, then perform outbound I/O |
| Loading full aggregate graphs for read-only views | Wastes memory and SQL bandwidth | Use `GetQuery().AsNoTracking().Select(...)` projections |
| Multiple collection `Include`s or nested projections without `.AsSplitQuery()` | Triggers Cartesian explosion and EF Core warning `20504` | Append `.AsSplitQuery()` whenever loading or projecting multiple collections |
| Injecting `IFormFile` or ASP.NET HTTP types into `QuizMate.Application` | Couples Application to HTTP transport (`ReferenceLayoutTests.Application_DoesNotDependOnIFormFile`) | Map `IFormFile` via `FormFileExtensions.ToFileUpload()` to `Abstractions.FileUpload` in the API layer |
| Bypassing `EntityBase` behaviour methods via public setters or raw `ExecuteUpdateAsync` without invariants | Breaks consistency and skips domain events / `AuditSaveChangesInterceptor` | Mutate through entity behaviour methods; reserve `ExecuteUpdateAsync` for narrow atomic counters/bulk updates |
