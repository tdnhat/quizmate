# Backend digest

The one page to read whole. Retrieve everything else via CLI: `python3 tools/kb.py search <words> [--kind ops|entities|events|jobs|hubs|dtos|pages]`, `show <id>`, `resolve <VERB> <route>`, `area <key>`, `exemplar <pattern>`. Rules and schemas: `kb/README.md`. Frontend work starts at `kb/frontend/digest.md`.

For implementation use the [backend workflow](../skills/quizmate-backend-change/SKILL.md). [Agent rules](../AGENTS.md) cover planning, migration, publication and review.

## 1. What this is

QuizMate is an online quiz and live-classroom platform built as a .NET 8 modular monolith (`quizmate.sln`) with PostgreSQL, ASP.NET Core Identity, Redis, Hangfire, and SignalR. Authoring quizzes supports draft editing, pre-publish validation, published-copy cloning (`PublishedCopy`), live hosted sessions, solo attempts, reviews, saved quizzes, and Redis-backed leaderboards.

The backend spans six projects under `backend/`: `QuizMate.Domain`, `QuizMate.Contracts`, `QuizMate.Application`, `QuizMate.Infrastructure`, `QuizMate.Api`, and `QuizMate.IntegrationTests`.

## 2. Areas

| Key | Prefix | Scope |
|---|---|---|
| `account` | `api/auth`, `api/family` | Registration with personas, JWT login, profile, password, avatar, parent–student links and managed child accounts (`AppUser`, `StudentProfile`, `TeacherProfile`, `ParentStudentLink`) |
| `curriculum` | `api/curriculums`, `api/grades`, `api/subjects`, `api/topics` | Knowledge taxonomy: curriculum → grade → subject → official or custom topic |
| `quizzes` | `api/quizzes`, `api/saved-quizzes` | Authoring, draft/publish copies, AI draft generation, image uploads, reviews, saved quizzes (`Quiz`, `Question`, `Answer`, `QuizPublishTracking`, `QuizReview`, `SavedQuiz`) |
| `quiz-sessions` | `api/quiz-sessions` | Live hosted quiz rooms, join codes, participants, answer scoring, session results (`QuizSession`, `QuizSessionParticipant`, `QuizSessionAnswer`) |
| `question-bank` | `api/question-bank` | Reusable tagged questions, copy-on-use import and exam-matrix generation (`QuestionBankItem`) |
| `classrooms` | `api/classrooms` | Classrooms, join codes, roster approval, groups (`Classroom`, `ClassroomMember`, `ClassroomGroup`) |
| `assignments` | `api/assignments` | Homework pinned to a published copy, targeting, practice/exam modes, gradebook (`Assignment`) |
| `results` | `api/results` | Solo, assignment and smart-practice submissions, grading of six question types, attempt history (`Result`, `ResultAnswer`) |
| `analytics` | `api/analytics` | Topic mastery, mistake notebook, smart practice, class heatmap, remedial assignments, parent dashboard, weekly digest (`StudentTopicMastery`, `MistakeEntry`, `ParentWeeklyDigest`) |
| `leaderboards` | `api/quizzes/{quizId:int}/leaderboard` | Per-quiz best-score Redis sorted-set rankings and live subscriptions |
| `arcade` | `api/arcade` | Topic practice: imported challenge revisions, four games, retry and review list (`ArcadeChallenge`, `ArcadeSession`, `ArcadeChallengeProgress`) |
| `websockets` | `/hubs/websocket` | Authenticated SignalR hub tracking active connection IDs and push channels |

Use `python3 tools/kb.py area <key>` for each area's details, metrics, and hazards.

## 3. Architecture and layering

```text
QuizMate.Api             Controllers, SignalR hubs, ApiExceptionHandler, HttpCurrentUser
   │
   ▼
QuizMate.Infrastructure  ApplicationDbContext, EF configs, repositories, UnitOfWorkBase, Hangfire, Redis, S3/Cloudinary, AI client
   │
   ▼
QuizMate.Application     Commands, queries, handlers, feature services, domain event handlers, jobs, realtime pushers
   │
   ├──► QuizMate.Contracts   Request/Response DTOs + EF-translatable GetSelection() projections
   ▼
QuizMate.Domain          Entities, domain events, repository interfaces, exceptions, enums, constants (zero project refs)
```

- **CQRS dispatch everywhere.** Controllers and `WebSocketHub` inject only `ICommandDispatcher`, `IQueryDispatcher`, and `ILogger<T>`. No MediatR; dispatchers resolve `ICommandHandler<,>` and `IQueryHandler<,>` directly from DI.
- **One path per use case.** Controller -> dispatcher -> handler (one-line forwarder) -> feature service (`<Feature>CommandService` or `<Feature>QueryService` behind `internal interface : IFeatureService`) -> domain entity + repositories -> `IUnitOfWork`.
- **Layer rules (by convention and review).** Keep project dependency direction, dispatcher-only entry points, DTO purity, handler naming, read-only query services (no `IUnitOfWork`), non-sealed entities with `private` setters and `virtual` navigations, and `IFormFile` out of Application.

## 4. Request path, auth, and errors

`Program.cs` wires `AddInfrastructure()`, `AddApplication()`, `AddQuizMateApi()`, `InitializeInfrastructureAsync()`, and `UseQuizMateApi()`. Middleware order in `backend/QuizMate.Api/Extensions/WebApplicationExtensions.cs`: `UseForwardedHeaders` -> `UseExceptionHandler` -> Swagger (Dev) / HSTS -> security headers -> HTTPS redirection -> CORS (`Frontend`) -> `UseRouting` -> `MapHub<WebSocketHub>("/hubs/websocket")` -> `UseAuthentication` -> `UseAuthorization` -> Hangfire dashboard (Dev) -> `/health/ready` -> `MapControllers`.

- **Auth & `ICurrentUser`.** JWT Bearer is the default Identity scheme. Query-string `access_token` is accepted only on `/hubs/websocket`. `HttpCurrentUser` reads claims without querying the DB; accessing `ICurrentUser.Id` when unauthenticated throws `UnauthorizedException` (401), so shared filters check `IsAuthenticated` first.
- **Access checks.** Controllers declare `[Authorize]`, `[AllowAnonymous]`, or `[Authorize(Roles = RoleNames.Admin)]`. Resource ownership and visibility (`IQuizPermissionChecker`, private quizzes returning 404 to non-owners) live in Application.
- **Errors.** `ApiExceptionHandler` maps `BadRequestException` (400), `UnauthorizedException` (401), `ForbiddenException` (403), `NotFoundException` (404), `ConflictException` / `AccountConflictException` / `DbUpdateConcurrencyException` (409), `TooManyRequestsException` (429), client-aborted `OperationCanceledException` (499), and `QuizPublishValidationException` (400 with structured `errors`) to RFC 7807 `ProblemDetails` with `traceId`.
- **Pagination.** Lists take `PagingRequest` (`page`, `pageSize`, max 100) and return `PagingResult<T>` via `QueryableExtensions.ToPagingResultAsync`, always with deterministic `.ThenBy*(e => e.Id)` ordering before paging.

## 5. Persistence and caching

- **Single `ApplicationDbContext`.** PostgreSQL via Npgsql with `EnableRetryOnFailure(3, 5s)`, `UseLazyLoadingProxies()`, and custom `ILIKE` case-insensitive string translation. No global tenant/soft-delete query filters; hard delete + FK cascades (except history-preserving `NoAction` FKs from `ResultAnswer`/`QuizSessionAnswer` to `Question`/`Answer` and `QuizSession.PublishedId`).
- **Unit of Work & repositories.** `UnitOfWorkBase<ApplicationDbContext>` shares the scoped `DbContext` with all `Repository<T>` instances through `IDbFactory`. `ux_*` unique index violations (`23505`) map automatically to `409 ConflictException`. Explicit multi-save transactions must use `IUnitOfWork.ExecuteTransactionAsync` (with named `cancellationToken: cancellationToken`) and load tracked entities inside the retry delegate.
- **Enums & naming.** New tables/columns use snake_case (`pk_`, `fk_`, `ux_`, `ix_`, `ck_`). Enums are stored as strings with `EnumCheckConstraint.In<T>()` check constraints and exposed as `string` in Contracts.
- **Redis.** `IDistributedCache` + `IDistributedCacheRepository` + `IConnectionMultiplexer` back SignalR scale-out, rate limiting, WebSocket connection/subscription state (`RedisWebSocketConnectionStore`), and leaderboard sorted sets (`RedisLeaderboardStore` using `ZADD GT CH`, `SET NX` rebuild locks, and atomic `tempKey` + `RENAME`).

## 6. Domain events, jobs, and realtime

- **Domain events.** Entities raise `IDomainEvent` records (IDs only) via `AddDomainEvent`. `UnitOfWorkBase.SaveChangesAsync` wraps saves with events in a transaction and dispatches `IDomainEventHandler<T>` inside the same transaction (up to 5 rounds).
- **Hangfire jobs.** Handlers/services enqueue `BaseJob` subclasses via `IBackgroundJobManager`. When a `DbTransaction` is active, `BackgroundJobManager` parks jobs at `DateTimeOffset.MaxValue` and `TransactionalJobFlushInterceptor` enqueues them on commit or deletes them on rollback. `Bootstrapper` discovers recurring schedules declared with `[RecurringJobAttribute]` on jobs and registers them in UTC.
- **SignalR.** `WebSocketHub` handles connection lifecycle; `QuizSessionRealtimePusher`, `QuizLeaderboardRealtimePusher`, and `QuizPublishRealtimePusher` push messages via `IWebSocketService` only after DB commit.

## 7. Tests, conventions, and hazards

- **Tests.** `QuizMate.IntegrationTests` runs against Testcontainers PostgreSQL and Redis. Per `AGENTS.md`, run `dotnet build` / `dotnet test` only when explicitly requested.
- **Static audit.** `./skills/quizmate-backend-change/scripts/check-conventions.sh` and `python3 tools/kb.py check`.
- **Hazards.**
  - Services injected into `public` Hangfire `BaseJob` constructors must have a `public interface` registered explicitly in `DependencyInjection.cs` (not `internal interface : IFeatureService`, which fails with `CS0051`).
  - `Quiz.GetQuery()` in Application (`QuizQueryExtensions.ExcludePublishedCopies`) must exclude `PublishedCopy` rows from authoring/library queries; runtime `QuizSession` and `Result` pin `PublishedId` / `QuizId` to the immutable published copy.
  - Never use `DateTime.UtcNow` in Domain/Application (use `TimeProvider`) or `IFormFile` in Application (convert via `FormFileExtensions.ToFileUpload()`).
