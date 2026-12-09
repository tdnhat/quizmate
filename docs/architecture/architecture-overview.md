# Architecture overview

This folder defines the engineering standard for the QuizMate backend. New features follow it. Existing features move to it through the [refactoring guidelines](refactoring-guidelines.md). The [Quiz Reviews feature](reference-implementation.md) implements every rule here and is the code to copy.

| Document | Read it to |
| --- | --- |
| [Foundation and Pragmatic DDD](foundation-and-ddd.md) | Understand the base entities, Unit of Work, `IDbFactory`, lazy loading, partial classes and aggregate rules |
| [Project structure](project-structure.md) | Decide which project, folder and namespace a class belongs in |
| [Coding conventions](coding-conventions.md) | Name types, methods, routes, tables and tests |
| [Feature development guide](feature-development-guide.md) | Build a feature step by step, with templates and a checklist |
| [Reference implementation](reference-implementation.md) | See the rules applied end to end in Quiz Reviews |
| [Refactoring guidelines](refactoring-guidelines.md) | Migrate a legacy feature, and find the known anti-patterns |

## Principles

1. **One use case, one path.** Every request follows the same path: controller → dispatcher → handler → feature service → domain and repositories → unit of work. Nothing skips a step, and nothing adds one.
2. **Thin edges, explicit middle.** Controllers and hubs translate transport into a command or query. Handlers forward to one service method. The feature service holds the use case, including its access rules, and the entity holds the state rules.
3. **The domain owns its state.** Entities change only through behaviour methods with business names. Properties have private setters. Invariants are checked where the state changes.
4. **The use case owns the commit.** Repositories read and stage changes. They never save. A command saves once through `IUnitOfWork`. Domain events run in that same transaction.
5. **Reads are projections.** Queries filter, order and page in SQL and project straight to the response. They never load entities to map them in memory and never save.
6. **Access is checked in the use case.** Attributes decide who may call an endpoint. The service decides what that caller may read or change, in reads as well as writes.
7. **Conventions over configuration.** Assembly scanning registers handlers, domain event handlers, repositories and feature services. Each feature service is registered through its own interface, which extends `IFeatureService`. Entity configurations are applied from their assembly.
8. **No speculative abstractions.** Add an interface, base class or pattern only when the feature in front of you needs it. No pipeline behaviours, no generic CRUD services, no mapping libraries, no MediatR.

## Layers and dependencies

```
QuizMate.Api             transport: controllers, SignalR hubs, ProblemDetails, current user
   │  references
   ▼
QuizMate.Infrastructure  EF Core: DbContext, entity configurations, repositories, unit of work, migrations, external clients
   │
   ▼
QuizMate.Application     use cases: commands, queries, handlers, feature services, domain event handlers, query composition
   │
   ├──────────────► QuizMate.Contracts   DTOs and response projections (references Domain)
   ▼
QuizMate.Domain          entities, domain events, repository interfaces, domain exceptions (no project references)
```

| Rule | Enforced by |
| --- | --- |
| `Domain` references no other QuizMate project. `Contracts` references only `Domain` | `LayerTests.Project_DoesNotReferenceOuterLayers` |
| `Application` references neither `Infrastructure` nor `Api` | `LayerTests.Project_DoesNotReferenceOuterLayers` |
| Only `Api` references `Infrastructure`, to compose the host | Project references |
| Controllers and hubs inject only `ICommandDispatcher`, `IQueryDispatcher` and `ILogger<T>` | `LayerTests.ControllersAndHubs_InjectOnlyDispatchers` |
| Commands and queries are records that carry data | `LayerTests.CommandsAndQueries_AreRecordsCarryingOnlyData` |
| Every command and query has exactly one handler | `LayerTests.EveryCommandAndQuery_HasExactlyOneHandler` |
| Feature folders, handler names, read-only query services, entity setters, domain events and repositories follow the layout | `ReferenceLayoutTests` |

`Application` uses the `Microsoft.EntityFrameworkCore` package (not the Infrastructure project) to materialise the `IQueryable` that repositories return. Domain stays free of EF Core.

## API startup

`Program.cs` composes `AddInfrastructure()`, `AddApplication()` and `AddQuizMateApi()`.
Infrastructure registers persistence and external clients. It also applies startup migrations and creates the storage bucket when configured.
The API registers Identity, JWT, controllers, SignalR and CORS. `UseQuizMateApi()` configures middleware and maps the HTTP and SignalR endpoints.
Bind configuration at registration using each settings type's `SectionName`. Inject `IOptions<T>` into the consumers of that configuration.
Startup validates the database, JWT signing key and selected storage provider before applying migrations or creating a bucket. JWT signing and validation use the same `JwtSettings`.
The frontend origins are configured under `Cors:AllowedOrigins` in `QuizMate.Api/appsettings.json`.

## Request flow

```
HTTP POST /api/quizzes/{quizId}/reviews
  │ [ApiController] validates SubmitQuizReviewRequest (DataAnnotations) ───► 400 ValidationProblemDetails
  ▼
QuizReviewController.Submit            builds SubmitQuizReviewCommand(quizId, request)
  ▼ ICommandDispatcher.SendAsync
SubmitQuizReviewCommandHandler          forwards to one service method
  ▼
QuizReviewCommandService.SubmitAsync    access and business rules ───► NotFound / Forbidden / Conflict exceptions
  │  QuizReview.Submit(...)               entity checks invariants and raises QuizReviewChangedDomainEvent
  │  IQuizReviewRepository.Add(review)
  ▼ IUnitOfWork.SaveChangesAsync
UnitOfWorkBase<ApplicationDbContext>    BEGIN; INSERT review; dispatch event ─► QuizReviewChangedDomainEventHandler
  │                                       (locks the quiz row, updates Quiz.Rating); UPDATE quiz; COMMIT
  ▼
QuizReviewCommandService                re-reads the review through QuizReviewResponse.GetSelection()
  ▼
201 Created + Location + QuizReviewResponse
```

Exceptions travel up unchanged. `ApiExceptionHandler` turns them into ProblemDetails.

## Cross-cutting concerns

| Concern | Where | How |
| --- | --- | --- |
| Authentication | `QuizMate.Api/DependencyInjection.cs` (JWT bearer) | `[Authorize]` on the controller class, `[AllowAnonymous]` on public reads, `[Authorize(Roles = "Admin")]` when a whole endpoint is admin-only |
| Resource access | Feature service | The service scopes its query for public quizzes, their owners and admins. Ownership checks use methods such as `review.IsAuthoredBy(currentUser.Id)` |
| Current user | `ICurrentUser` (`Application/Abstractions`) | Read from JWT claims by `HttpCurrentUser`. Never load the user entity to know who is calling |
| Shape validation | Request DTO | DataAnnotations. `[ApiController]` returns 400 `ValidationProblemDetails` with `errors` before the action runs |
| Business validation | Feature service | Existence, access, ownership, uniqueness and state checks that need the database |
| Invariants | Entity | Behaviour methods throw `BadRequestException` when a change would break the entity |
| Errors | `ApiExceptionHandler` | `NotFoundException` 404, `ForbiddenException` 403, `ConflictException` 409, `BadRequestException` 400, `UnauthorizedAccessException` 401, anything else 500. RFC 7807 body with `traceId` |
| Transactions | `IUnitOfWork` (`Domain/Common`) → `UnitOfWorkBase<TContext>` (`IDbFactory`) | One `SaveChangesAsync` per command. Saves that raise domain events run in a transaction automatically. `ExecuteTransactionAsync` wraps `CreateExecutionStrategy()` for retry-safe multi-save transactions |
| Domain events | `EntityBase.AddDomainEvent` → `UnitOfWorkBase` → `IDomainEventHandler<T>` | Dispatched after the save, inside the same transaction. Handlers change tracked entities and the unit of work saves them |
| Concurrency | Database | `ux_` unique indexes turn duplicate races into 409. Row locks (`LockForUpdateAsync`) serialise read-modify-write aggregates |
| Time | `TimeProvider` & `AuditSaveChangesInterceptor` | Injected into services and passed to entity methods; `AuditSaveChangesInterceptor` stamps `CreatedAt`/`UpdatedAt` on save |
| Lazy loading | `UseLazyLoadingProxies()` | Enabled in `AddPersistence`; entities are unsealed with `protected` parameterless constructors and `virtual` navigations. Queries still prefer SQL projections |
| Logging | `ILogger<T>` | Unhandled exceptions are logged by `ApiExceptionHandler` |

## Error contract

The frontend does not read error bodies. The status code is the contract. Messages are English and written for developers. Clients must not parse them.

| Situation | Status |
| --- | --- |
| Request shape invalid (DataAnnotations, model binding) | 400 with `errors` |
| Entity invariant broken, or a state precondition fails | 400 |
| Not signed in | 401 |
| Signed in but not allowed (not the owner, not eligible) | 403 |
| Resource missing, or a parent the caller cannot read | 404 |
| Duplicate or conflicting state (pre-check or `ux_` index) | 409 |

## Decisions that differ from common templates

| Decision | Why |
| --- | --- |
| In-house dispatchers instead of MediatR | Two small interfaces cover the need. No pipeline behaviours, so the use case remains visible in the service |
| Repositories expose `IQueryable` (`GetQuery`) | Services compose filtering, ordering, paging and projection in one query. Aggregate-specific predicates live on the repository interface so they are reused |
| Response DTOs expose `GetSelection()` | The projection stays beside its response fields. Application composes queries and passes the expression to `Select` |
| Hard delete with a domain event | No feature needs to restore deleted data. Add soft delete per aggregate when one does |
| `int` identities generated by PostgreSQL | See [ADR 0002](../adr/0002-integer-entity-ids-and-coordinated-release.md) |
| snake_case names for new tables | Native PostgreSQL style. Legacy PascalCase tables keep their names until a migration renames them deliberately |
