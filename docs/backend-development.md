# Backend development guide

New features follow the [architecture standard](architecture/architecture-overview.md), with Quiz Reviews as the [reference implementation](architecture/reference-implementation.md). Use this guide to work on existing features. Use the current checkout to establish how a feature runs today, and the [refactoring guidelines](architecture/refactoring-guidelines.md) to see which features still use the legacy layout and when each one moves.

## Resolve the layout first

| Feature | Layout today | Where the use case lives |
| --- | --- | --- |
| Quiz Reviews | Reference: `<Area>/{Commands,Queries}/<Feature>/` | `QuizReviewCommandService`, `QuizReviewQueryService` |
| Categories, saved quizzes, results, quizzes, quiz sessions, account | Legacy: flat `Application/<Area>/` folder | One `<Feature>Service` per area, behind an `I<Feature>Service` interface |

Every feature already dispatches commands and queries, projects reads with `GetSelection()` on the response DTO, and commits through `IUnitOfWork`. A behavioural fix in a legacy feature stays in its current layout; moving it is a separate pull request (see the [rules for refactoring changes](architecture/refactoring-guidelines.md#rules-for-every-refactoring-change)). `LegacyLayoutTests` rejects new types in the legacy namespaces, so new use cases go into the reference layout even when their area has not moved yet.

## Commands and queries

Start with the transport action, its current authorization, and the React caller. Check the response body, status and any persisted effect before changing the implementation. [CategoryController](../backend/QuizMate.Api/Controllers/CategoryController.cs) and [CategoryTests](../backend/QuizMate.IntegrationTests/Tests/CategoryTests.cs) provide a small example of both paths.

| Existing endpoint | Flow |
| --- | --- |
| `GET /api/categories/slug/{slug}` | The controller dispatches `GetCategoryBySlugQuery`. The service filters by slug and projects with `CategoryResponse.GetSelection()`. Anonymous access, `quizCount` and `404` for unknown slugs are the contract. |
| `POST /api/categories/toggle-featured/{id}` | The controller dispatches `ToggleFeaturedCategoryCommand`. The service checks the admin role, loads the tracked category, calls `Category.ToggleFeatured` and commits once. |

Keep request records as data and let handlers delegate to the feature service. Pass cancellation from the transport boundary. Apply resource access filters in reads as well as writes. Keep filtering, ordering and pagination in SQL before materialising results.

### Trace a scoped read

`GET /api/results/{id}` flows through [ResultController](../backend/QuizMate.Api/Controllers/ResultController.cs), `GetResultByIdQuery` and [ResultService](../backend/QuizMate.Application/Results/ResultService.cs). The service composes the query on `IResultRepository.GetQuery()`: it filters by result ID and, for regular users, by owner, then projects with `ResultResponse.GetSelection()`. A scoped miss for a regular user runs an existence query to keep the API's distinction between `403` and `404`. [ResultTests](../backend/QuizMate.IntegrationTests/Tests/ResultTests.cs) covers owner, admin, other user and unknown ID.

## Transactions and realtime behaviour

Each command saves once. When an entity raises a domain event, `UnitOfWorkBase.SaveChangesAsync` opens the transaction and runs the event handlers inside it, so the change and its reactions commit together. Submitting a result works this way: `Result.Submit` raises `QuizCompletedDomainEvent`, and its handler increments the quiz's completion count in the same transaction.

- Prefer one save for a single logical write. Use `ExecuteTransactionAsync` only when later steps need data that an earlier save produced. Keep image storage, outbound HTTP and SignalR notifications outside the database transaction.
- Each [QuizSessionHub](../backend/QuizMate.Api/Hubs/QuizSessionHub.cs) method dispatches one command, which commits, and then broadcasts the payloads the command returned. Compare host and participant behaviour against the [SignalR client](../frontend/src/services/signalr/hubs/quizSessionHub.ts) and [QuizSessionTests](../backend/QuizMate.IntegrationTests/Tests/QuizSessionTests.cs). Keep hub method names, event names, recipient groups and payloads compatible unless the change explicitly revises them.
- `QuizSessionService` checks access and owns session changes. It calls `IQuizSessionResultsReader` to read and rank participants for the results endpoint and the two live-session commands that produce final standings.
- `SessionParticipantCommandService` owns joining, leaving and submitting answers. It and the host's next-question command use the same live-question mapping for the SignalR payload.
- Use DTOs at the transport boundary to control payloads. For session results, the integration tests exercise the host and participant receiving `quizEnded`, where serialising an EF graph previously broke the SignalR connection.

## Integration tests and migrations

- Use the [API test factory](../backend/QuizMate.IntegrationTests/Infrastructure/QuizMateApiFactory.cs) to exercise the real API, authentication and PostgreSQL. The factory replaces image storage and AI with fakes. Use the closest test as a starting point and assert the response and persisted effect, including ownership or host access where relevant.
- Retain the existing integration fixtures and naming. When a change fixes a `*_KnownIssue` or `*_KnownGap`, rewrite that assertion to cover the intended behaviour.
- Add migrations to the existing EF history in `QuizMate.Infrastructure/Migrations`. Production applies them with the EF migrations bundle from CI; `Database:MigrateOnStartup` lets local and test hosts apply them at startup. Check the database target before running a migration.
