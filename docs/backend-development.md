# Backend development guide

New features follow the [architecture standard](architecture/architecture-overview.md), with Quiz Reviews as the [reference implementation](architecture/reference-implementation.md). Use this guide to work on existing features. Use the current checkout to establish how a feature runs today. The [refactor plan](backend-refactor-plan.md) defines the target architecture and when each change belongs. This guide uses existing QuizMate code and tests as starting points for each pattern.

## Resolve the layout first

| Responsibility | Single-project layout | Layered layout introduced in Phase 1 |
| --- | --- | --- |
| HTTP and SignalR | `QuizMate.Api` controllers and hubs | `QuizMate.Api` remains the transport host |
| Use cases | Logic spread across controllers, the hub and repositories | Use cases move into `QuizMate.Application` as each feature adopts CQRS |
| API contracts | `QuizMate.Api/DTOs` | `QuizMate.Contracts` |
| Entities and EF | `QuizMate.Api/Models`, `Data`, `Repositories` and `Migrations` | Entities in `QuizMate.Domain`. Persistence and migrations in `QuizMate.Infrastructure` |

The project split alone does not make an endpoint CQRS. Follow the handler and registration conventions once they exist on the branch. Keep `Contracts` dependency-free by placing EF projections that reference domain entities beside the application queries or their mappers. Look up the existing repository and service interfaces before moving them as part of a feature change.

## Commands and queries

Start with the transport action, its current authorization, and the React caller. Check the response body, status and any persisted effect before changing the implementation. [CategoryController](../backend/QuizMate.Api/Controllers/CategoryController.cs) and [CategoryTests](../backend/QuizMate.IntegrationTests/Tests/CategoryTests.cs) provide a small example of both paths.

| Existing endpoint | Pattern when migrating |
| --- | --- |
| `GET /api/categories/slug/{slug}` | The controller forwards a query. The query filters by slug and projects to the existing DTO. Keep anonymous access, `quizCount` and the `404` response for unknown slugs. |
| `POST /api/categories/toggle-featured/{id}` | The controller forwards a command. The use case enforces the Admin requirement, loads the tracked category, flips `IsFeatured` and commits once. Preserve the current success response and the anonymous, non-admin and missing-category cases. |

For migrated features, keep request records as data and let handlers delegate to a feature service when it owns the use-case logic. Pass cancellation from the transport boundary. Apply resource access filters in reads as well as writes. For read-only queries, project directly to the response where EF can translate the expression. Keep filtering, ordering and pagination in SQL before materialising results.

### Trace a scoped read

`GET /api/results/{id}` flows through [ResultController](../backend/QuizMate.Api/Controllers/ResultController.cs), `GetResultByIdQuery` and [ResultService](../backend/QuizMate.Application/Results/ResultService.cs) to [ResultRepository](../backend/QuizMate.Infrastructure/Repositories/ResultRepository.cs). The repository filters by result ID and, for regular users, by owner before projecting answers. The service attaches quiz data to an authorized result. A scoped miss for a regular user uses an existence query to preserve the API's distinction between `403` and `404`. [ResultTests](../backend/QuizMate.IntegrationTests/Tests/ResultTests.cs) covers owner, admin, other user and unknown ID.

## Transactions and realtime behaviour

The legacy `QuizRepository.DeleteQuizAsync` uses multiple saves during quiz deletion. The legacy [QuizSessionHub](../backend/QuizMate.Api/Hubs/QuizSessionHub.cs) calls `QuizSessionRepository.RecordAnswerAsync` and then saves the participant's score separately. Trace these flows before moving persistence into a command.

- Prefer one save for a single logical write. Wrap dependent saves in one transaction when later steps need persisted data. Keep image storage, outbound HTTP and SignalR notifications outside the database transaction.
- Compare host and participant behaviour against the [SignalR client](../frontend/src/services/signalr/hubs/quizSessionHub.ts) and [QuizSessionTests](../backend/QuizMate.IntegrationTests/Tests/QuizSessionTests.cs). Keep hub routes, method names, event names, recipient groups and payloads compatible unless the change explicitly revises them.
- Use DTOs at the transport boundary to control payloads. For session results, the integration tests exercise the host and participant receiving `quizEnded`, where serialising an EF graph previously broke the SignalR connection.

## Integration tests and migrations

- Use the [API test factory](../backend/QuizMate.IntegrationTests/Infrastructure/QuizMateApiFactory.cs) to exercise the real API, authentication and PostgreSQL. The factory replaces image storage and AI with fakes. Use the closest test as a starting point and assert the response and persisted effect, including ownership or host access where relevant.
- Retain the existing integration fixtures and naming. When a change fixes a `*_KnownIssue` or `*_KnownGap`, rewrite that assertion to cover the intended behaviour.
- Locate `ApplicationDbContext` and EF migrations on the current branch. The single-project layout migrates at startup. The layered rollout adds `Database:MigrateOnStartup` so production can use the bundle and local or test hosts can still apply migrations. Follow the [ID migration phase](backend-refactor-plan.md#phase-4-migrate-entity-ids-to-auto-incrementing-integers) for legacy data and coordinated contract changes.
