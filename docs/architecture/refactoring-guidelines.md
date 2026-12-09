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
| H1 | `IUnitOfWork` doubles as a repository locator. It exposes five repository properties and constructs the repositories itself with `new` | `Application/Interfaces/IUnitOfWork.cs`, `Infrastructure/Repositories/UnitOfWork.cs`; used by `ResultService` and `SavedQuizService` (6 calls each), `QuizSessionService`, `QuizService`, `CategoryService` | Two instances of each repository per request, dependencies hidden from constructors, and the commit boundary type cannot change without touching every service | Roadmap step 1 |
| H2 | A cross-aggregate reaction is wired as a direct service call. `Result.Submit` returns a `(Result, QuizCompleted)` tuple and `ResultService` calls `QuizCompletedHandler` itself | `Domain/Entities/Result.cs`, `Domain/Events/QuizCompleted.cs`, `Application/Quizzes/QuizCompletedHandler.cs`, `Application/Results/ResultService.cs` | Every new caller that completes a quiz must remember to call the handler. The pattern will be copied | Roadmap step 2 |
| H3 | Legacy entities expose public setters on business fields (`QuizSessionAnswer` 12, `ResultAnswer` 7, `AppUser`, `Quiz`, `QuizSession`, `SavedQuiz` 5 each) | `Domain/Entities/*` | Invariants can be bypassed from any service | Roadmap step 4, per aggregate |

### Medium

| # | Finding | Where | Risk | Fix |
| --- | --- | --- | --- | --- |
| M1 | Repository registration is inconsistent: `IQuizRepository` and `ISavedQuizRepository` are registered in `Program.cs`, the other three exist only through `IUnitOfWork` | `Api/Program.cs` | A service that injects `IResultRepository` fails at runtime | Roadmap step 1 |
| M2 | The unit of work maps one feature's unique index by name (`UniqueSessionAnswerIndex`) | `UnitOfWork.SaveAsync` | Each new rule would add a special case | Rename the index to `ux_quiz_session_answers_...` in a migration, then delete the special case (keep its message in a service pre-check if the frontend shows it) |
| M3 | One large `OnModelCreating` mixes fluent configuration with `[Table]` attributes on entities | `Infrastructure/Data/ApplicationDbContext.cs` (294 lines), `Domain/Entities/Quiz.cs` | Hard to find an entity's mapping. EF attributes leak into Domain | Roadmap step 3 |
| M4 | Flat feature folders: `<Feature>Commands.cs`, `<Feature>Queries.cs` and one `<Feature>Service` mixing reads and writes | `Application/{Quizzes,Results,Categories,SavedQuizzes,QuizSessions}` | Reads can depend on the unit of work. `QuizSessionService` is 330 lines | Roadmap step 5 |
| M5 | Integration tests read some bodies as `JsonNode` instead of Contracts types | `CategoryTests`, `ResultTests`, `QuizTests` (3), `QuizSessionTests` | Contract renames are not caught at compile time | Convert while migrating each feature |
| M6 | Domain types in the wrong place: `CategoryListing` enum inside `ICategoryRepository.cs`, `QuizListFilter` under `Repositories` | `Domain/Repositories` | Discoverability | Move with the feature in step 5 |
| M7 | `Quiz.Tags` has no value comparer (EF warns when generating migrations) | `ApplicationDbContext` | In-place list edits may not be detected as changes | Add a value comparer in the quiz configuration (step 3) |

### Low

| # | Finding | Where | Fix |
| --- | --- | --- | --- |
| L1 | Legacy contract names: `*Dto`, `*RequestDto`, `QuizQueryObject` | `Contracts/{Quiz,Category,...}` | Rename only with the frontend in a planned contract release. Internal names may change when the JSON shape is identical |
| L2 | Legacy handler names without `Command`/`Query` (`GetResultByIdHandler`) | `Application/*/*Queries.cs` | Rename when the feature moves to its folder |
| L3 | `AddSwaggerGen` is called twice | `Program.cs` lines 62–63 | Delete the parameterless call |
| L4 | The CORS policy is named `AllowAllOrigins` but allows two specific origins | `Program.cs` | Rename the policy (for example `Frontend`) and read the origins from configuration |
| L5 | `Program.cs` registers infrastructure services inline (276 lines) | `Program.cs` | Move registrations into `AddInfrastructure(configuration)` in `QuizMate.Infrastructure/DependencyInjection.cs` |
| L6 | `UserMappers` in `Application/Mappers` maps in memory | `Application/Mappers/UserMappers.cs` | Replace with projections when Account is migrated |

### Fixed as part of this work

- `AccountService` did not compile on the .NET 8 SDK (`throwIfEndOfStream:` is named `throwOnEndOfStream`). Renamed; behaviour unchanged.

## Migration roadmap

Each step is independent enough for its own pull request, in this order. Steps 1 to 3 are infrastructure with no behaviour change. Step 5 repeats per feature.

### Step 1. Repositories through constructors (H1, M1)

1. Make each legacy repository interface extend `IRepository<TEntity>` once its entity derives from `Entity`, or register it through a second scan of `I*Repository` interfaces until then.
2. Change each service to inject the repositories it uses instead of `unitOfWork.XRepository`.
3. Remove the repository properties from `IUnitOfWork` and the `new` calls from `UnitOfWork`. Remove the two manual registrations from `Program.cs`.

Done when `IUnitOfWork` has only `SaveChangesAsync` and `ExecuteTransactionAsync`, and `RepositoryInterfaces_HaveExactlyOneImplementation` covers every repository.

### Step 2. Quiz completion as a domain event (H2)

1. Make `Result` derive from `Entity` and raise `QuizCompletedDomainEvent(QuizId)` from `Result.Submit`. Return only the `Result`.
2. Move the logic of `QuizCompletedHandler` into `Application/DomainEventHandlers/QuizCompletedDomainEventHandler`. Keep its atomic SQL increment of `Completions` (ADR 0004).
3. Delete the direct call from `ResultService` and the manual registration.

Done when `ResultTests` pass unchanged and the completion count still updates in the result's transaction.

### Step 3. Entity configurations (M3, M7)

Move each entity's mapping from `OnModelCreating` into `Data/Configurations/<Area>/<Entity>Configuration.cs`, keeping every existing table, column and index name, and remove `[Table]` attributes. Add the `Quiz.Tags` value comparer. Generating a migration afterwards must produce an empty migration, which proves the model is unchanged. Delete it.

### Step 4. Domain hardening per aggregate (H3)

For each aggregate, starting with `QuizSession` (most setters, most rules): make setters private, add behaviour methods for every state change the services perform today, and derive from `Entity`. Do this in the same pull request as step 5 for that feature.

### Step 5. Feature folders, one feature per pull request (M4, M5, M6, L2)

Order by risk, lowest first: Categories, SavedQuizzes, Results, Quizzes, QuizSessions (including the hub). For each:

1. Split `<Feature>Service` into `<Feature>CommandService` and `<Feature>QueryService` under `<Area>/Commands/<Feature>/` and `<Area>/Queries/<Feature>/`. Move records and handlers with them, renaming handlers to `<Message>Handler`.
2. Move repository interfaces and filters to `Domain/<Area>/Repositories` and repositories to `Infrastructure/Repositories/<Area>`.
3. Convert the feature's tests to typed Contracts DTOs and `Happy/Failure/Validation` regions.
4. Extend `ReferenceLayoutTests` so the rules apply to the migrated feature.

### Step 6. Composition root (L3, L4, L5)

Move infrastructure registrations into `AddInfrastructure`, fix the duplicate Swagger call and the CORS policy name. Verify with the full integration suite and a manual CORS check from the frontend origin.

### Step 7. Contract names (L1)

Only as part of a planned frontend release: rename `*Dto` contracts to `*Request`/`*Response`. Internal renames that keep the JSON identical can happen in step 5.

## Signs that a change is going wrong

- A migrated service still injects `IUnitOfWork` only to reach a repository.
- A migration generated during a structural refactor is not empty.
- An integration assertion was edited in a "move" commit.
- A new helper, base class or interface has only one user.
- A feature exists in both the flat and the folder layout.
