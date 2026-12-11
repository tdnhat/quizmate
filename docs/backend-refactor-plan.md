# Backend refactor plan

Status: **Complete.** Phases 0–6 and the convention migration are implemented. On 2026-12-11 this branch also received the frontend V2 work and branch `v2`, whose [V2 architecture plan](v2-architecture-plan.md) now drives backend work (open items in [V2 known issues](v2-known-issues.md)). Pending before `main`: runtime verification on the combined branch, the production cutover with the greenfield `InitialV2` migration, and the frontend port to the V2 contracts ([Frontend V2 plan §13.2](frontend-v2-plan.md#132-integration-with-backend-v2-2026-12-11)). Last updated: 2026-12-11. Current architecture standards and ADR status live in [architecture decisions](../kb/architecture/decisions.md).

Move `backend/QuizMate.Api` from a single project where controllers talk to repositories directly to a layered, CQRS-style architecture with thin controllers, a behaviour-rich domain and an integration test suite. Preserve the frontend contract during the structural refactor and coordinate the change from string IDs to numeric IDs in a dedicated migration phase.

## 1. Current state

| Area | Today |
|---|---|
| Layout | Five projects (Phase 1); every feature uses commands and queries (Phase 3) |
| Request flow | Controllers and `WebSocketHub` inject only the dispatchers; each feature's `<Feature>Service` in `QuizMate.Application` holds the use cases. Live sessions change over REST and push through `IQuizSessionRealtimePusher` |
| Domain | Behaviour methods (`Category.Update`, `Quiz.ReplaceQuestions`, `Result.Grade`, `QuizSession.AdvanceQuestion`, …) own changes to their business fields through private setters |
| Persistence | Repository interfaces live in Domain. Services own save and transaction boundaries. Production uses the EF migrations bundle, and local and test hosts can migrate at startup |
| Current user | `ICurrentUser` from the `nameid` claim, in HTTP requests and hub invocations (`HubCallerFilter`); `AccountService` loads the user entity by id where it changes it |
| Errors | Services throw the domain exceptions; `ApiExceptionHandler` returns ProblemDetails, live session actions included; a failed realtime push is logged, never thrown |
| Reads | Projected to the response DTOs in SQL (for example, `QuizSummaryResponse.GetSelection()`); quiz lists return a filtered total count |
| Logging | `ILogger` (Phase 2) |
| Tests | `QuizMate.IntegrationTests` (85 tests, Testcontainers PostgreSQL) and `QuizMate.ArchitectureTests` (9 reflection tests), run in CI on `ubuntu-latest` |
| Runtime | .NET 8 |

The frontend does not read any field of error response bodies, so the error format can change freely.

## 2. Target architecture

```
QuizMate.Api             host: Program.cs, controllers and hubs that only dispatch commands/queries
QuizMate.Application     use cases: <Feature>/{Commands,Queries}, feature services, domain event handlers
QuizMate.Contracts       request/response DTOs and response selections
QuizMate.Domain          entities with behaviour, domain events, repository interfaces, domain exceptions
QuizMate.Infrastructure  DbContext, EF configuration, repositories, migrations, external clients (AI, image storage)
```

Dependency direction: `Api → Infrastructure → Application → Contracts → Domain`. Application also references Domain directly; only `Api` references `Infrastructure` (for DI registration). Infrastructure references Application because it implements Application's ports (image storage, AI, tokens) and, until Phase 3, repository interfaces that still use DTOs. Repository interfaces move to `Domain` as each feature is migrated.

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
| IDs | Use PostgreSQL-generated `int` primary keys for entities with a single-column key, including ASP.NET Core Identity users and roles. Use `int` for the corresponding foreign keys and preserve Identity's composite keys. Slugs, join codes, SignalR connection IDs and image storage provider IDs remain strings. |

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

Result: done. The suite found and fixed four bugs: the `quizEnded` payload dropped the SignalR connection (entity reference cycle), `passingScore` was compared with points instead of a percentage, `my-sessions` threw `NullReferenceException`, and ending a session over REST left its join code open. Known issues still asserted as today's behaviour (tests named `*_KnownIssue`/`*_KnownGap`) are listed in Phase 5.

### Phase 1: Solution skeleton

- Keep all backend projects, including integration tests, on `net8.0`. Use the .NET 8 SDK in CI, .NET 8 SDK and runtime images in Docker, and EF Core 8 tooling for the migrations bundle.
- Split into the five projects above by moving code only (no behaviour change).
- Stop applying migrations at startup in production: run an EF migrations bundle from CI; keep a `Database:MigrateOnStartup` flag for the docker-compose stack.

Generating a migration before and after the split gave the same output. CI now requires `QUIZMATE_DB_CONNECTION_STRING` and a successful migration bundle before both production deploy paths. Startup migrations default to off and production always skips them. The EF tools use `DesignTimeDbContextFactory` and require only the database connection to apply the bundle.

Found: the EF model has drifted from the `InitialCreate` snapshot. Any new migration picks up `timestamp with time zone` → `without time zone` changes (from `Npgsql.EnableLegacyTimestampBehavior`) and re-seeds roles and categories (seed data uses `Guid.NewGuid()` and `DateTime.UtcNow`). Fix this in Phase 4, before generating its migration: fixed seed values and an explicit timestamp column type.

### Phase 2: Cross-cutting plumbing

- CQRS abstractions, dispatchers and the handler scanner.
- Exception middleware + exception types + ProblemDetails.
- `ICurrentUser` from claims; remove the per-request `FindByEmailAsync` lookups.
- Unit of work with `ExecuteTransactionAsync` and audit stamping; repositories stop calling `SaveChangesAsync`.
- Replace `Console.WriteLine` with `ILogger`.
- Architecture tests (reflection based): controllers/hubs inject only dispatchers; `Contracts` holds DTOs and response selections and references only `Domain`; commands/queries are records carrying only data; exactly one handler per command/query; `Domain` references no `Infrastructure`.

Result: done.
- Dispatchers and the handler scanner: `QuizMate.Application.Abstractions.Messaging` and `AddApplication()`. No feature uses them yet.
- `ApiExceptionHandler` (an `IExceptionHandler`) writes ProblemDetails with a `traceId`. 500s hide the message outside Development.
- Tokens now carry `nameid`. `LegacyTokenClaimsTransformation` adds it to tokens issued before the change. Phase 4 removes that fallback and requires a new token.
- `IUnitOfWork.SaveChangesAsync` / `ExecuteTransactionAsync`. `CreatedAt` is stamped for `IAuditableEntity`; `UpdatedAt` needs a separate column migration.
- Deleting a quiz now saves once instead of twice. A test covers a quiz with results, saves and live-session answers.
- `QuizMate.ArchitectureTests` lists the controllers and the hub that do not inject only dispatchers yet (`NotYetMigrated`). Each Phase 3 PR removes its entry, and a test fails if an entry is stale.

### Phase 3: Migrate features (one PR each, easiest first)

1. Categories
2. Saved quizzes
3. Results (move scoring into `Result.Grade`)
4. Quizzes (including AI generation and image upload)
5. Account (Identity)
6. Quiz sessions + `QuizSessionHub` (the hub dispatches commands)

Per feature: Contracts DTOs with response selections, commands/queries + feature service, entity behaviour methods, repositories reduced to queries, controller dispatching only, tests green.

Result: done, one stacked branch per feature (`refactor/cqrs-categories` → `-saved-quizzes` → `-results` → `-quizzes` → `-account` → `-quiz-sessions`).
- Projection expressions live on their response DTOs in Contracts. Application query callers pass `GetSelection()` to LINQ `Select`.
- `QuizListFilter` (Domain) represents `ListQuizzesRequest` below the service; quizzes and saved quizzes share one filter, sort and page implementation.
- The hub dispatches one command per method and broadcasts the payloads the command returns, after its commit. The payloads are typed DTOs with the same JSON.
- The AI draft endpoint still returns the `Quiz` entity, because the frontend reads that shape. Replace it with a draft DTO in Phase 4.
- Responses whose values were wrong are now correct: saved quizzes and results include the category and owner, update returns the saved quiz, and the category quiz count is correct after an update. Editing a quiz without changing its title keeps its slug.
- Status changes: unknown join codes and quizzes return 404 instead of 500, and Identity failures on register return 400 instead of 500. Unexpected errors return 500 ProblemDetails instead of 400 with the exception message.
- Live sessions: leaving sets `leftAt`, and joining again makes the participant active again.

### Phase 4: Migrate entity IDs to auto-incrementing integers

- Use PostgreSQL `GENERATED BY DEFAULT AS IDENTITY` for entity primary keys. Use `IdentityUser<int>`, `IdentityRole<int>` and `IdentityDbContext<AppUser, IdentityRole<int>, int>` for Identity. Convert user and role references in claims, logins, tokens and role memberships while preserving their existing relationships and credential data.
- Add a migration to the existing EF history. In one transaction, map each table's legacy string IDs to integers, backfill primary keys and all references, and rebuild the affected constraints and indexes. Cover both GUIDs and seeded category IDs such as `programming`, including references with no database foreign-key constraint. Give category and role seeds fixed integer IDs and set each identity sequence to generate values above the largest assigned ID.
- Change REST and SignalR payloads to JSON numbers for entity IDs and update React types to `number`, parsing route parameters at the boundary. Assign IDs to new questions and answers when saved. Use local form keys for unsaved items, including AI drafts, and send `id: null` for new nested items in update requests. Keep `categoryId` as a string in the outbound Python AI adapter. Existing GUID links expire and users can reopen migrated data from in-app lists or history. Links based on slugs or join codes continue to work.
- Put the decimal user ID in the JWT `NameIdentifier` claim and require users to sign in again after the cutover. Let active multiplayer sessions finish, pause writes and back up PostgreSQL. Run the migrations bundle and release the API and React together. If smoke checks fail before writes resume, restore the backup and redeploy both previous versions. After writes resume, fix forward on the new schema to retain new data.

Done when the migration passes on an empty database and on a copy with legacy data. Compare row counts and relationships, verify existing accounts and roles, and confirm new inserts use unused IDs. Exercise quiz editing, AI drafts, saved quizzes, result history and a host/participant SignalR session. Verify the numeric payloads, legacy GUID link behaviour and slug and join-code links.

Result: implemented and verified locally. The migration preserves legacy rows through per-table key maps and rebuilds foreign keys before committing. The API and SignalR use numeric entity IDs, and AI generation returns an unsaved draft. Tokens issued before the cutover require sign-in again. Local verification covered the frontend build, 89 integration tests, 9 architecture tests, and PostgreSQL 16 migrations on a fresh database and on a populated synthetic legacy fixture. The migration also rolled back on a broken legacy session reference. Production cutover still needs the coordinated release and database backup above.

### Phase 5: Domain hardening and known issues

- Do not send `IsCorrect` to quiz takers (separate take-quiz DTO).
- Enforce `IsPublic` on reads.
- Unique index on `QuizSessionAnswers(QuizSessionId, ParticipantId, QuestionId)` (closes the concurrent double-answer race).
- Quiz discovery, category, created and saved lists return `PagingResult<T>` with `items`, `totalCount`, `page` and `pageSize`. The count uses the same visibility and filters as the items. The API accepts `page >= 1` and `pageSize` from 1 to 100, sorts by `createdAt` or `questionCount` alongside the existing options, and uses quiz ID to break ties.
- Validate avatar uploads before storage. The API accepts JPEG, PNG, GIF and WebP when the file extension matches the image header. Invalid files return 400.
- A graded solo submission originally raised `QuizCompleted` to increment a stored `Completions` column; later work ([ADR 0005](adr/0005-derived-values-and-rebuildable-caches.md)) dropped stored derived columns (`QuestionCount`, `Rating`, `Completions`), computed them in queries, and replaced `QuizCompletedDomainEvent` with `ResultSubmittedDomainEvent` for the Redis-backed leaderboard.
- Business fields managed by domain methods use private setters. The AI adapter returns the existing unsaved draft response without constructing persisted entities.

### Phase 6: Cleanup

- Cloudinary and S3 implement the provider-neutral `IImageStorage` interface.
- MVC and SignalR use the built-in `System.Text.Json` serializers for their DTO payloads.
- Initialize response DTOs and represent optional Identity data as nullable. Keep required request fields subject to MVC validation and preserve EF relationship nullability. Check missing signing keys, required claims and storage responses at their respective boundaries.
- Record the main decisions in the ADRs for [layering and CQRS](adr/0001-layered-application-and-cqrs.md), [integer IDs and release](adr/0002-integer-entity-ids-and-coordinated-release.md), [quiz visibility and read contracts](adr/0003-quiz-visibility-and-read-contracts.md) and [atomic writes](adr/0004-atomic-answer-and-completion-writes.md).

## 4. Effort and risks

- Phase 3 is the bulk of the work; quizzes and quiz sessions/hub are about 60% of it because their logic is spread across controllers, repositories and the hub.
- Assert frontend response shapes in Phase 0 to catch unintended contract changes. Update the relevant assertions for numeric IDs in Phase 4. Rehearse the migration and restore on a database copy before scheduling the cutover.
- Keep each PR small enough to review in one sitting; never mix moving code with changing behaviour in the same PR.


## 5. Delivery summary

| Phases | Implementation on the refactor branch |
|---|---|
| 0–3 | PostgreSQL integration and architecture coverage, .NET 8 layering, command/query dispatch, claims-based current user, ProblemDetails, unit of work and feature migration across REST and SignalR |
| 4 | Integer entity and Identity keys, preserved legacy relationships and credentials, numeric REST/SignalR and React contracts, and an EF migrations bundle |
| 5 | Private-quiz scoping, take-quiz DTOs, unique live answers, paged lists, avatar validation, a transactional completion count and domain-owned setters |
| 6 | Provider-neutral image storage, System.Text.Json, nullable cleanup and four ADRs |

Phase 4 verification was recorded on the integer-ID implementation using a synthetic legacy fixture. The combined branch passed the .NET 8 build, 197 integration tests, 20 architecture tests and the EF model-drift check. A production backup and cutover rehearsal remain open. Before applying the live-answer index, check for existing duplicate answers on the target database.

The Quiz Reviews convention migration moved the remaining session and Account types, consolidated image validation and cleanup, and made the application layout checks global ([architecture decisions](../kb/architecture/decisions.md)). The Step 9 contract release added result paging, account conflict codes and `204` quiz image deletion responses.
