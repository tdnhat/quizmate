# Backend refactor plan

Status: proposed · Last updated: 2026-12-08

Goal: move `backend/QuizMate.Api` from a single project where controllers talk to repositories directly to a layered, CQRS-style architecture with thin controllers, a behaviour-rich domain and an integration test suite, **without breaking the API contract the frontend uses**.

## 1. Current state

| Area | Today |
|---|---|
| Size | One project, .NET 8, 91 `.cs` files, ~5,200 lines (migrations excluded) |
| Layout | Controllers, Hubs, Repositories, Models, DTOs, Mappers and Services all in `QuizMate.Api` |
| Request flow | Controllers inject `IUnitOfWork` and `UserManager`; business logic is spread over controllers, repositories and `QuizSessionHub` |
| Domain | Anaemic entities with public setters; rules live in repositories (e.g. result scoring) and controllers |
| Persistence | 24 `SaveChangesAsync` calls inside repositories plus 14 `SaveAsync` calls in controllers/hub; migrations applied at startup |
| Current user | 29 `FindByEmailAsync` lookups followed by "User not found" checks |
| Errors | 11 ad hoc `try/catch` blocks in controllers; `UseExceptionHandler("/error")` points at an endpoint that does not exist |
| Reads | Entities loaded and mapped in memory; paging returns no total count |
| Logging | 30 `Console.WriteLine` calls |
| Tests | None (CI runs `dotnet test` on an empty set) |
| Runtime | .NET 8, whose support ended on 2026-11-10 |

The frontend does not read any field of error response bodies, so the error format can change freely.

## 2. Target architecture

```
QuizMate.Api             host: Program.cs, controllers and hubs that only dispatch commands/queries
QuizMate.Application     use cases: <Feature>/{Commands,Queries}, feature services, domain event handlers
QuizMate.Contracts       request/response DTOs only (+ static GetSelection() projections)
QuizMate.Domain          entities with behaviour, domain events, repository interfaces, domain exceptions
QuizMate.Infrastructure  DbContext, EF configuration, repositories, migrations, external clients (AI, image storage)
```

Dependency direction: `Api → Application → Domain, Contracts`; `Infrastructure → Domain`; only `Api` references `Infrastructure` (for DI registration).

### Conventions

| Topic | Convention |
|---|---|
| Use cases | `public record XCommand(...) : ICommand<TResponse>` / `XQuery : IQuery<TResponse>`, handlers in the same `<Feature>Commands.cs` / `<Feature>Queries.cs` file, real logic in `<Feature>Service` beside them |
| Dispatching | Small in-house `ICommandDispatcher` / `IQueryDispatcher`; handlers registered by assembly scanning (shared helper, not copied per project). No pipeline behaviours: validation, permissions and transactions happen in the service |
| Controllers & hubs | Inject only the dispatchers; return DTOs |
| Validation | DataAnnotations on request DTOs for shape; existence, ownership, uniqueness and state checks are explicit in the service |
| Errors | One exception middleware; `NotFoundException` (404), `BadRequestException` (400), `ForbiddenException` (403), `ConflictException` (409); body is RFC 7807 ProblemDetails. Not-found is 404 (not 400) |
| Current user | `ICurrentUser` read from JWT claims (add the `NameIdentifier` claim); no per-request user lookups |
| Persistence | Repositories only query; `IUnitOfWork.SaveChangesAsync` once per use case, `ExecuteTransactionAsync` for multi-step work; `CreatedAt`/`UpdatedAt` stamped in `SaveChangesAsync` |
| Domain | Behaviour methods on entities (`Quiz.Update`, `Quiz.ReplaceQuestions`, `Result.Grade`), gradually `private set`; domain events dispatched after save |
| Reads | `Select(XResponse.GetSelection())` projections (must stay EF-translatable); `PagingResult<T>` with total count |
| Ids | Keep `string` GUID ids and ASP.NET Core Identity (changing them costs more than it returns) |

### Deliberately not adopted

- Returning 400 for not-found, or mixing 400/403 for permission failures.
- Error message literals as the API contract.
- Global lazy-loading proxies (hidden N+1 queries).
- Multi-tenancy, sagas, outbox: not needed at this scale.

## 3. Phases

Every phase is one or more PRs that keep the integration tests green and the API contract unchanged unless stated.

### Phase 0: Safety net

- Add `QuizMate.IntegrationTests` (xUnit, `WebApplicationFactory`, Testcontainers PostgreSQL).
- Cover every endpoint the frontend calls: auth, quiz CRUD, AI generation (mock), image upload/delete, results, saved quizzes, categories, quiz sessions and the SignalR hub flow; include the authorization cases (owner/admin/other user).
- Move the backend CI job to `ubuntu-latest` (Testcontainers needs Linux Docker) and make it run the tests.

Done when: every frontend-used endpoint has at least a happy-path and an authorization test.

### Phase 1: Runtime upgrade and solution skeleton

- Upgrade to .NET 10 (LTS) and update packages.
- Split into the five projects above by moving code only (no behaviour change).
- Stop applying migrations at startup in production: run an EF migrations bundle from CI; keep a `Database:MigrateOnStartup` flag for the docker-compose stack.

### Phase 2: Cross-cutting plumbing

- CQRS abstractions, dispatchers and the handler scanner.
- Exception middleware + exception types + ProblemDetails.
- `ICurrentUser` from claims; remove the per-request `FindByEmailAsync` lookups.
- Unit of work with `ExecuteTransactionAsync` and audit stamping; repositories stop calling `SaveChangesAsync`.
- Replace `Console.WriteLine` with `ILogger`.
- Architecture tests (reflection based): controllers/hubs inject only dispatchers; `Contracts` holds only DTOs and references no other project; commands/queries are records carrying only data; exactly one handler per command/query; `Domain` references no `Infrastructure`.

### Phase 3: Migrate features (one PR each, easiest first)

1. Categories
2. Saved quizzes
3. Results (move scoring into `Result.Grade`)
4. Quizzes (including AI generation and image upload)
5. Account (Identity)
6. Quiz sessions + `QuizSessionHub` (the hub dispatches commands)

Per feature: Contracts DTOs (+ `GetSelection()`), commands/queries + feature service, entity behaviour methods, repositories reduced to queries, controller dispatching only, tests green.

### Phase 4: Domain hardening and known issues

- Do not send `IsCorrect` to quiz takers (separate take-quiz DTO).
- Enforce `IsPublic` on reads.
- Unique index on `QuizSessionAnswers(QuizSessionId, ParticipantId, QuestionId)` (closes the concurrent double-answer race).
- `PagingResult<T>` with total count (coordinate with the frontend).
- `PUT /api/quizzes/{id}` returns the saved quiz (today it returns the unsaved model with empty `slug`/`appUser`).
- Domain events, e.g. `QuizCompleted` updating `Completions` and `Rating`.
- Move entity setters to `private set` where behaviour methods exist.

### Phase 5: Cleanup

- Rename `ICloudinaryService` to `IImageStorage`.
- Replace Newtonsoft.Json with System.Text.Json.
- Fix nullable warnings.
- Record decisions as ADRs in `docs/adr/`.

## 4. Effort and risks

- Phase 3 is the bulk of the work; quizzes and quiz sessions/hub are about 60% of it because their logic is spread across controllers, repositories and the hub.
- Main risk: silently changing the API contract the frontend relies on. Phase 0 exists to catch that; response shapes are asserted with the Contracts DTOs.
- Keep each PR small enough to review in one sitting; never mix moving code with changing behaviour in the same PR.
