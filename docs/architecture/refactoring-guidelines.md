# Refactoring guidelines

The [backend refactor plan](../backend-refactor-plan.md) moved QuizMate to layered CQRS (phases 0 to 6). This document defines the next stage: bringing each existing feature up to the standard set by [Quiz Reviews](reference-implementation.md). It lists the gaps found in the current code, the rules for closing them safely, and the order to do it in.

## Rules for every refactoring change

1. **Behaviour first.** Before moving code, make sure integration tests cover the endpoint's success, permission failures, not-found paths and persisted effects. Add the missing ones in a separate commit that passes on the old code.
2. **Move or change, never both.** A pull request either restructures code with identical behaviour or changes behaviour. Never both in the same commit.
3. **One feature per pull request.** Migrate a whole feature (its commands, queries, service, repository and tests) at once. Never leave half a feature in each style.
4. **Contracts are frozen.** Routes, status codes, response shapes and SignalR names stay as they are unless the change says otherwise and the [React callers](../../frontend/src/api) are updated in the same release.
5. **No schema change without a migration review.** Renaming tables or columns to snake_case is a separate, deliberate migration, not a side effect of adding a configuration class. Generate it against a local database and read the diff.
6. **Follow the new standard in the files you migrate, nowhere else.** Do not reformat untouched features.
7. **Keep architecture tests green, and tighten them.** When a feature is migrated, extend the relevant `ReferenceLayoutTests` rule to cover it.

## Audit of the current backend

Findings from reviewing the code on the current branch against the standard. Severity reflects risk to correctness and to future work, not effort.

### High

| # | Finding | Where | Risk | Fix |
| --- | --- | --- | --- | --- |
| H1 | ~~`IUnitOfWork` doubles as a repository locator~~ **Done** | `Domain/Common/IUnitOfWork.cs`, `Infrastructure/Data/UnitOfWorkBase.cs`, `Infrastructure/Data/DbFactory.cs` | Replaced with `UnitOfWorkBase<TContext>` + `IDbFactory`; all services inject repositories directly | Completed |
| H2 | A cross-aggregate reaction is wired as a direct service call. `Result.Submit` returns a `(Result, QuizCompleted)` tuple and `ResultService` calls `QuizCompletedHandler` itself | `Domain/Entities/Result.Partial.cs`, `Domain/Events/QuizCompleted.cs`, `Application/Quizzes/QuizCompletedHandler.cs`, `Application/Results/ResultService.cs` | Every new caller that completes a quiz must remember to call the handler. The pattern will be copied | Roadmap step 2 |
| H3 | ~~Legacy entities expose public setters on business fields~~ **Done (foundation)** | `Domain/Entities/*`, `ReferenceLayoutTests.Entities_ChangeStateOnlyThroughBehaviourMethods` | All domain entities now derive from `EntityBase` / `Entity` / `AuditEntity`, use `private`/`protected` setters, and support lazy-loading proxies | Remaining: enrich legacy entities with behaviour methods per feature (step 4) |

### Medium

| # | Finding | Where | Risk | Fix |
| --- | --- | --- | --- | --- |
| M1 | ~~Repository registration is inconsistent~~ **Done** | `Infrastructure/DependencyInjection.cs` | All `IRepository<T>` implementations are scanned and registered automatically via `AddPersistence` / `AddRepositories` | Completed |
| M2 | ~~The unit of work maps one feature's unique index by name (`UniqueSessionAnswerIndex`)~~ **Done** | `UnitOfWorkBase.SaveCoreAsync`, `QuizSessionAnswerConfiguration` | Renamed index to `ux_quiz_session_answers_quiz_session_id_participant_id_question_id`; `QuizSessionService.SubmitAnswerAsync` keeps the custom conflict message | Completed |
| M3 | ~~One large `OnModelCreating` mixes fluent configuration with `[Table]` attributes on entities~~ **Done** | `Infrastructure/Data/Configurations/**` | Extracted 10 `IEntityTypeConfiguration<T>` files and removed `[Table]` from `Domain/Entities/Quiz.cs` (`ReferenceLayoutTests.DomainEntities_HaveNoEfTableAttributes`) | Completed |
| M4 | Flat feature folders: `<Feature>Commands.cs`, `<Feature>Queries.cs` and one `<Feature>Service` mixing reads and writes | `Application/{Quizzes,Results,Categories,SavedQuizzes,QuizSessions}` | Reads can depend on the unit of work. `QuizSessionService` is 330 lines | Roadmap step 5 |
| M5 | Integration tests read some bodies as `JsonNode` instead of Contracts types | `CategoryTests`, `ResultTests`, `QuizTests` (3), `QuizSessionTests` | Contract renames are not caught at compile time | Convert while migrating each feature |
| M6 | Domain types in the wrong place: `CategoryListing` enum inside `ICategoryRepository.cs`, `QuizListFilter` under `Repositories` | `Domain/Repositories` | Discoverability | Move with the feature in step 5 |
| M7 | ~~`Quiz.Tags` has no value comparer (EF warns when generating migrations)~~ **Done** | `Infrastructure/Data/Configurations/Quizzes/QuizConfiguration.cs` | Added explicit `ValueComparer<List<string>>` in `QuizConfiguration` | Completed |

### Low

| # | Finding | Where | Fix |
| --- | --- | --- | --- |
| L1 | Legacy contract names: `*Dto`, `*RequestDto`, `QuizQueryObject` | `Contracts/{Quiz,Category,...}` | Rename only with the frontend in a planned contract release. Internal names may change when the JSON shape is identical |
| L2 | Legacy handler names without `Command`/`Query` (`GetResultByIdHandler`) | `Application/*/*Queries.cs` | Rename when the feature moves to its folder |
| L3 | ~~`AddSwaggerGen` is called twice~~ **Done** | `Api/DependencyInjection.cs` | Cleaned up during composition-root extraction |
| L4 | ~~The CORS policy is named `AllowAllOrigins` but allows two specific origins~~ **Done** | `Api/DependencyInjection.cs`, `Api/Settings/CorsSettings.cs` | Policy renamed to `Frontend` reading `Cors:AllowedOrigins` from configuration |
| L5 | ~~`Program.cs` registers infrastructure services inline (276 lines)~~ **Done** | `Program.cs`, `Infrastructure/DependencyInjection.cs`, `Api/DependencyInjection.cs` | Moved registrations into `AddInfrastructure` and `AddQuizMateApi` |
| L6 | `UserMappers` in `Application/Mappers` maps in memory | `Application/Mappers/UserMappers.cs` | Replace with projections when Account is migrated |

### Fixed as part of this work

- `AccountService` did not compile on the .NET 8 SDK (`throwIfEndOfStream:` is named `throwOnEndOfStream`). Renamed; behaviour unchanged.
- Multi-collection EF loads/projections (`QuizRepository`, `QuizSessionRepository`, `QuizService`, `ResultService`) now use `.AsSplitQuery()`; PostgreSQL search (`CaseInsensitiveSqlTranslatingExpressionVisitorFactory`) translates `string.Contains`/`StartsWith`/`EndsWith` to `ILIKE ... ESCAPE '\'`.
- `ApiExceptionHandler` maps client-aborted `OperationCanceledException` to `499` and `DbUpdateConcurrencyException` to `409 Conflict`.
- Legacy repositories simplified to composable `GetQuery()` projections; `QuizQueryExtensions` moved to `QuizMate.Application/Quizzes`.
- `FileUpload` decouples `QuizMate.Application` from `IFormFile` (`ReferenceLayoutTests.Application_DoesNotDependOnIFormFile`); `CancellationToken` and `TimeProvider` propagated across Application, Infrastructure and `QuizSessionHub`; `QuizQueryObject` inherits `PagingRequest`; controllers return typed DTOs.

## Migration roadmap

Each step is independent enough for its own pull request, in this order. Steps 1 to 3 are infrastructure with no behaviour change. Step 5 repeats per feature.

### Step 1. Repositories through constructors (H1, M1) — **Done**

Completed: every repository interface extends `IRepository<TEntity>`, every service injects its repositories directly through constructors, `IUnitOfWork` (`QuizMate.Domain.Common`) is implemented by `UnitOfWorkBase<ApplicationDbContext>` via `IDbFactory`, and `RepositoryInterfaces_HaveExactlyOneImplementation` + `UnitOfWork_DoesNotExposeRepositoryProperties` enforce it.

### Step 2. Quiz completion as a domain event (H2)

1. Make `Result` derive from `Entity` and raise `QuizCompletedDomainEvent(QuizId)` from `Result.Submit`. Return only the `Result`.
2. Move the logic of `QuizCompletedHandler` into `Application/DomainEventHandlers/QuizCompletedDomainEventHandler`. Keep its atomic SQL increment of `Completions` (ADR 0004).
3. Delete the direct call from `ResultService` and the manual registration.

Done when `ResultTests` pass unchanged and the completion count still updates in the result's transaction.

### Step 3. Entity configurations (M3, M7) — **Done**

Moved each entity's mapping from `OnModelCreating` into `Data/Configurations/<Area>/<Entity>Configuration.cs`, removed `[Table]` from `Quiz.cs`, and added the `Quiz.Tags` `ValueComparer<List<string>>`. Verified with an empty equivalence migration and `ReferenceLayoutTests.DomainEntities_HaveNoEfTableAttributes`.

### Step 4. Domain hardening per aggregate (H3)

For each aggregate, starting with `QuizSession` (most setters, most rules): make setters private, add behaviour methods for every state change the services perform today, and derive from `Entity`. Do this in the same pull request as step 5 for that feature.

### Step 5. Feature folders, one feature per pull request (M4, M5, M6, L2)

Order by risk, lowest first: Categories, SavedQuizzes, Results, Quizzes, QuizSessions (including the hub). For each:

1. Split `<Feature>Service` into `<Feature>CommandService` and `<Feature>QueryService` under `<Area>/Commands/<Feature>/` and `<Area>/Queries/<Feature>/`. Move records and handlers with them, renaming handlers to `<Message>Handler`.
2. Move repository interfaces and filters to `Domain/<Area>/Repositories` and repositories to `Infrastructure/Repositories/<Area>`.
3. Convert the feature's tests to typed Contracts DTOs and `Happy/Failure/Validation` regions.
4. Extend `ReferenceLayoutTests` so the rules apply to the migrated feature.

### Step 6. Composition root (L3, L4, L5) — **Done**

Infrastructure and API registrations live in `QuizMate.Infrastructure/DependencyInjection.cs` and `QuizMate.Api/DependencyInjection.cs`, Swagger registration is deduplicated, and the `"Frontend"` CORS policy reads `Cors:AllowedOrigins`.

### Step 7. Contract names (L1)

Only as part of a planned frontend release: rename `*Dto` contracts to `*Request`/`*Response`. Internal renames that keep the JSON identical can happen in step 5.

## Signs that a change is going wrong

- A migrated service still injects `IUnitOfWork` only to reach a repository.
- A migration generated during a structural refactor is not empty.
- An integration assertion was edited in a "move" commit.
- A new helper, base class or interface has only one user.
- A feature exists in both the flat and the folder layout.
