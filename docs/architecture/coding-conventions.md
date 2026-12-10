# Coding conventions

These conventions apply to new code and to code moved during a migration. Keep the existing names of legacy code you edit for behaviour only. [Backend naming conventions](../../skills/quizmate-backend-change/references/naming.md) covers verb choice in more depth. Every example below comes from Quiz Reviews.

## Names

### Types

| Kind | Pattern | Example |
| --- | --- | --- |
| Command | `<Verb><Resource>Command` | `SubmitQuizReviewCommand`, `DeleteQuizReviewCommand` |
| Query | `Get<Resource>[s][<Qualifier>]Query` | `GetQuizReviewsQuery`, `GetQuizReviewByIdQuery`, `GetQuizReviewSummaryQuery` |
| Handler | `<Message>Handler` | `SubmitQuizReviewCommandHandler`, `GetQuizReviewsQueryHandler` |
| Feature service | `<Feature>CommandService`, `<Feature>QueryService` (singular resource) | `QuizReviewCommandService`, `QuizReviewQueryService` |
| Request DTO | `<Verb><Resource>Request` | `SubmitQuizReviewRequest`, `UpdateQuizReviewRequest` |
| Frontend response | `<Resource>Response` or `<Operation>Response`, including items in lists and paged results | `QuizReviewResponse`, `GetQuizReviewSummaryResponse`, `PagingResult<QuizSummaryResponse>` |
| Nested response | `<Owner><Thing>Response` | `QuizRatingCountResponse` |
| Entity | Singular noun | `QuizReview` |
| Domain event | `<Entity><PastTenseFact>DomainEvent` | `ResultSubmittedDomainEvent` |
| Domain event handler | `<Event>Handler` | `ResultSubmittedDomainEventHandler` |
| Repository | `I<Entity>Repository`, `<Entity>Repository` | `IQuizReviewRepository`, `QuizReviewRepository` |
| Entity configuration | `<Entity>Configuration` | `QuizReviewConfiguration` |
| Projections | `GetSelection()` on the response DTO | `QuizReviewResponse.GetSelection()` |
| Controller | `<Resource>Controller` (singular) | `QuizReviewController` |
| Integration test class | `<Resource>Tests` | `QuizReviewTests` |

Do not use `Dto`, `Model`, `Info`, `Data`, `Manager` or `Helper` in new type names.

### Methods

| Where | Pattern | Example |
| --- | --- | --- |
| Command service | Business verb + `Async` | `SubmitAsync`, `UpdateAsync`, `DeleteAsync` |
| Query service | `ListAsync`, `GetByIdAsync`, `Get<Shape>Async` | `GetSummaryAsync` |
| Entity, creating | Static factory named for the business act | `QuizReview.Submit(...)` |
| Entity, changing | Verb for the business change | `Update`, `Delete`, `QuizSession.AdvanceQuestion` |
| Entity, asking | `Is…`/`Has…`/`Can…` | `IsAuthoredBy(userId)` |
| Repository, query to compose | `GetQuery[By<Scope>]` returning `IQueryable<T>` | `GetQueryByQuiz(quizId)` |
| Repository, tracked load or null | `Find[By<Scope>]Async` | `FindByQuizAsync(quizId, id, ct)` |
| Repository, check | `Exists[By<Key>]Async` | `ExistsByAuthorAsync` |
| Repository, best or single aggregate read | `Get<Qualifier>Async` | `IResultRepository.GetBestAsync` |
| Repository, collection read | `List<Qualifier>Async` | `IResultRepository.ListBestByQuizAsync` |
| Repository, stage changes | `Add`, `Remove` (synchronous, never save) | `quizReviewRepository.Add(review)` |
| Controller action | Short resource-relative name | `GetReviews`, `GetReview`, `GetSummary`, `Submit`, `Update`, `Delete` |
| Guard that throws | `Ensure<Condition>Async` | `IQuizPermissionChecker.EnsureCanReadAsync` |

### Parameters and variables

- IDs carry their role: `quizId`, `reviewId`, `authorId`. Use `id` only when the method already names the resource (`FindByQuizAsync(quizId, id, ...)`).
- Message parameters match their type: `command`, `query`, `request`, `domainEvent`, `cancellationToken`.
- Lambda parameters in production code are named after the element, never `x` or `q`: `review => review.QuizId == quizId`. Reflection queries in architecture tests may use `t`, `p` and `h`.
- Booleans read as statements: `isRatingChanged`, `IsCompletedByAuthor`.

### Constructor injection

Use a regular constructor for injected dependencies. Assign dependencies used by the class to `private readonly` fields named `_camelCase`. Pass parameters needed only by the base class directly to `base(...)`.

## HTTP routes

- Plural, lowercase resources. Nest a child resource under its parent when it cannot exist without it: `api/quizzes/{quizId:int}/reviews`.
- Constrain route IDs (`{reviewId:int}`).
- Use verbs only for actions that are not CRUD. Prefer a sub-resource: `GET .../reviews/summary`.
- `POST` returns `201 Created` (`ActionResult<T>` with `CreatedAtAction`) pointing at a `GET` for the new resource. `PUT` and `GET` return `Task<TResponse>` directly. `DELETE` returns `IActionResult` (`204 NoContent`).
- Lists return `PagingResult<T>` and take `[FromQuery] PagingRequest` (or a subtype such as `ListQuizzesRequest : PagingRequest`; `page`, `pageSize`, maximum 100).
- File uploads convert `IFormFile` to `FileUpload` at the API boundary (`FormFileExtensions.ToFileUpload()`); `QuizMate.Application` never depends on `IFormFile` (`ReferenceLayoutTests.Application_DoesNotDependOnIFormFile`).
- JSON is camelCase through System.Text.Json. Do not add `[JsonPropertyName]` unless a legacy contract needs it.

## Database

New tables use PostgreSQL naming. Legacy PascalCase tables keep their names.

| Object | Pattern | Example |
| --- | --- | --- |
| Table | snake_case plural | `quiz_reviews` |
| Column | snake_case | `author_id`, `created_at` |
| Primary key | `pk_<table>` | `pk_quiz_reviews` |
| Foreign key | `fk_<table>_<referenced table>_<column>` | `fk_quiz_reviews_quizzes_quiz_id` |
| Unique index for a business rule | `ux_<table>_<columns>` | `ux_quiz_reviews_quiz_id_author_id` |
| Other index | `ix_<table>_<columns>` | `ix_quiz_reviews_quiz_id_created_at` |
| Check constraint | `ck_<table>_<column>` | `ck_quiz_reviews_rating` |
| Migration | `<Verb><What>` | `AddQuizReviews` |

A `ux_` prefix is a promise: the unit of work reports any violation of it as `409 Conflict`. Name a unique index `ix_` when a violation indicates a bug rather than a user conflict.

Every foreign key states its delete behaviour. Cascade from the owning aggregate (`quizzes` → `quiz_reviews`). Restrict from users, so deleting a user with content is an explicit decision.

## Enums and constants

Enums and shared constants have one home in `QuizMate.Domain`, so a value is defined once and every layer (Contracts projections, Application, EF configurations, controllers) references the same symbol. This is the one exception to sharing by area: the folders are central, the files inside are split by area.

| Kind | Where | Example |
| --- | --- | --- |
| A closed set of values an entity stores or a contract carries | `Domain/Enums/<Area>Enums.cs` | `QuizDifficulty`, `QuestionType` and `QuizSessionStatus` |
| A value used by more than one feature or layer | `Domain/Constants/<Subject>.cs`, a `static class` of `const` | `RoleNames.Admin` in `[Authorize(Roles = RoleNames.Admin)]` and the role seed |
| A limit that belongs to one entity | A `const` on the entity, used by its behaviour methods and its `IEntityTypeConfiguration` | `Quiz.TitleMaxLength` and `QuizReview.MaxRating` |
| A value only one class uses | A `private const` in that class | `UnitOfWorkBase.MaxDomainEventRounds` |
| An Infrastructure detail (cache keys, storage folders, configuration sections) | Infrastructure, next to its owner | `CacheConst.RedisCacheKeys` and `S3Settings.SectionName` |

Rules for enums:

- **Store enums as strings.** Map each enum property with `HasConversion<string>()`. The member name is the stored value and the JSON value, so never rename a member. Add new members freely.
- **Generate the check constraint from the enum.** Build the `IN (...)` list from `Enum.GetNames<T>()` so the constraint always matches the type, and add a migration when you add a member.
- **Keep string contracts.** Requests and responses expose the enum as a `string`, so the frontend contract does not change. Application parses incoming values with `Enum.TryParse` without ignoring case, and throws `BadRequestException` listing the allowed names. Projections in `GetSelection()` call `.ToString()`.
- **Give wire names that differ from the member name a `[StringValue]`** and read them with `EnumExtensions.GetStringValue()`, as `WebSocketEnum.ActionType` does.
- **Number only enums whose numbers are a contract**, such as `WebSocketEnum.MessageContentType` sent to the client. Never renumber those.

## C# style

- Follow [backend/.editorconfig](../../backend/.editorconfig): 4-space indentation, Allman braces, and leading-comma wrapping on multiline parameter and argument lists (`resharper_csharp_wrap_before_comma = true`).
- One public type per file, except: a feature's command records and handlers share `<Feature>Commands.cs`, and its query records and handlers share `<Feature>Queries.cs`. Small nested response types share their owner's file. Rich domain entities split properties/navigations (`<Entity>.cs`) from behaviour (`<Entity>.Partial.cs` or `<Entity>.<Responsibility>.cs`) as documented in [Foundation and Pragmatic DDD](foundation-and-ddd.md#5-domain-entity-structure--partial-class-conventions).
- Block-scoped namespaces in production projects, as in the rest of the backend. File-scoped namespaces in test projects.
- Explicit constructors with `private readonly _field` fields for services, handlers, repositories and controllers. Pass parameters needed only by a base class directly to `base(...)`.
- `sealed` on non-entity classes that are not designed for inheritance. Domain entities must remain unsealed with a `protected` parameterless constructor and `virtual` navigation properties (`protected set`) to support EF Core lazy-loading proxies (`ReferenceLayoutTests.Entities_SupportLazyLoadingProxies`). `internal` on handlers, services and domain event handlers. Only messages, contracts, entities and repository interfaces are public.
- `record` for commands, queries and domain events. `sealed class` with `get; set;` properties for Contracts DTOs, to match the existing contracts and model binding. `PagingRequest` is the exception: it is unsealed so a list can derive from it to add filters.
- Nullable reference types are on. Return `T?` only from `Find…` methods. Everything else returns a value or throws.
- `async` methods end with `Async`, take a `CancellationToken cancellationToken` as the last parameter and pass it on. Entities never take one.
- Expression-bodied members for one-line forwarding (handlers, controller actions, repository queries).
- No `#region` in production code. Integration tests use `Happy cases`, `Failure cases` and `Validation cases` regions.
- Comments explain why, not what. Put the rule a service enforces in its `<summary>`, and the reason for a non-obvious statement in a line comment (the `ZADD GT CH` arguments in `RedisLeaderboardStore`).
- Time comes from `TimeProvider.GetUtcNow().UtcDateTime`. Never `DateTime.UtcNow` in Application, Domain, or token issuance.

## Shared services and permission checkers

Extract shared application logic only when two or more callers share the same responsibility and can depend on one contract. Place shared services where their scope lives rather than creating catch-all helper classes:

| Scope | Placement | Examples |
| --- | --- | --- |
| Domain-agnostic primitives | `Application/Common/` | `QueryableExtensions`, `EnumValues`, `ImageFileValidator` |
| Cross-cutting runtime/transport | `Application/Abstractions/` | `ICurrentUser`, `IWebSocketConnectionStore`, `WebSocketServiceExtensions` |
| Area-wide shared capability | `Application/<Area>/` (`IFeatureService`) | `IQuizPermissionChecker`, `IQuizLeaderboardRebuilder`, `IQuizLeaderboardEntryReader` |
| Single-feature rule | Feature command/query service | Feature-specific ownership, host, or eligibility rules |

For cross-feature resource access, use an injectable `internal interface I<Resource>PermissionChecker : IFeatureService` instead of `static` helpers:

- Inject only read-only repositories and `ICurrentUser` — never `IUnitOfWork`.
- Expose SQL-composable visibility filters (`GetReadFilter()`, `GetReadableQuery()`), boolean checks (`CanReadAsync`, `CanManage`), and throwing guards (`EnsureCanReadAsync`, `EnsureCanManage`).
- Keep `404` vs `403` semantics explicit and consistent across callers.

## Querying: LINQ vs raw SQL

Prefer pure EF Core LINQ for all standard queries; drop down to raw SQL only inside a repository method when LINQ cannot express or efficiently execute the operation.

| Approach | When to use | Rules |
| --- | --- | --- |
| Pure EF Core LINQ (default) | Standard filtering, sorting, joins, grouping, paging, and `DTO.GetSelection()` projections | Compose on `GetQuery()`, filter access in SQL, order with a deterministic tie-breaker, use `.AsNoTracking()` on reads and `.AsSplitQuery()` on multi-collection projections, and batch by ID set (`Contains`) to avoid N+1 queries |
| Raw SQL (explicit escape hatch) | PostgreSQL-specific operators, window functions/`DISTINCT ON`, recursive CTEs, or verified hot-path/bulk set operations that EF LINQ cannot translate cleanly | Keep inside a repository method, always parameterize inputs (no interpolated SQL identifiers/values from user input), project into a dedicated small read model, and add a brief comment explaining why LINQ was insufficient |

## Errors

Throw the domain exception from the layer that owns the rule. Image storage adapters report invalid upload inputs as `BadRequestException`. The unit of work maps the duplicate session-answer constraint to the existing conflict detail for concurrent requests. `ApiExceptionHandler` maps client-aborted `OperationCanceledException` to `499` and `DbUpdateConcurrencyException` to `409 Conflict`.

| Exception | Status | Typical thrower |
| --- | --- | --- |
| `BadRequestException` | 400 | Entity invariant (`QuizReview.SetContent`) |
| `ForbiddenException` | 403 | Command service ownership or eligibility rule |
| `new NotFoundException("Result not found.")` | 404 | Feature service |
| `ConflictException` | 409 | Service pre-check, or the unit of work for a `ux_` index |

Messages are complete English sentences ending with a period: "You have already reviewed this quiz."

## Tests

- **Integration test names** follow `<Action>_<Condition>_<Expected>`: `Submit_QuizNotCompleted_ReturnsForbidden`.
- **Status codes** are asserted with `ShouldHaveStatus`. Validation failures also assert the failing field in `errors`.
- **Bodies** are read as Contracts types (`ReadFromJsonAsync<QuizReviewResponse>`). Do not use `JsonNode` in new tests.
- **Persisted effects** are read through a fresh scope's `ApplicationDbContext` with `AsNoTracking`, or through another public endpoint (`GET /api/quizzes/{quizId}/leaderboard`).
- **Each test** creates its own users and quizzes through the API, so tests can run in any order against the shared container.
- **Concurrency rules** (unique indexes, row locks) get a test that sends parallel requests.
- **Architecture tests** name the rule and list offenders, for example `Entities_ChangeStateOnlyThroughBehaviourMethods`.
