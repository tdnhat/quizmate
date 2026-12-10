---
kind: architecture
title: Layering and project structure
status: as-built
owner: backend team
updated: 2026-12-10
related: [architecture/overview, architecture/cqrs, architecture/coding-conventions, patterns/command-endpoint]
---

## Solution projects

| Project | Role | Allowed project references |
|---|---|---|
| `backend/QuizMate.Domain` | Entities, domain events, repository interfaces, exceptions, enums, constants | None |
| `backend/QuizMate.Contracts` | Request and response DTOs plus EF-translatable `GetSelection()` expressions | `QuizMate.Domain` |
| `backend/QuizMate.Application` | Commands, queries, handlers, feature services, domain event handlers, jobs, pushers | `QuizMate.Domain`, `QuizMate.Contracts` |
| `backend/QuizMate.Infrastructure` | `ApplicationDbContext`, EF configurations, migrations, repositories, Unit of Work, Redis, Hangfire, AI/image clients | `QuizMate.Domain`, `QuizMate.Contracts`, `QuizMate.Application` |
| `backend/QuizMate.Api` | Composition root, controllers, SignalR `WebSocketHub`, `ApiExceptionHandler`, `HttpCurrentUser` | `Application`, `Contracts`, `Domain`, `Infrastructure` |
| `backend/QuizMate.ArchitectureTests` | Reflection gates (`LayerTests`, `ReferenceLayoutTests`) | All production projects |
| `backend/QuizMate.IntegrationTests` | End-to-end API/Hub/DB tests using Testcontainers PostgreSQL & Redis | `QuizMate.Api` (and transitive projects) |

Dependency direction and layout rules are enforced by `backend/QuizMate.ArchitectureTests/LayerTests.cs` and `backend/QuizMate.ArchitectureTests/ReferenceLayoutTests.cs`.

## Feature placement

Code is grouped by **area** (`Account`, `Curriculum`, `Quizzes`, `QuestionBank`, `Classrooms`, `Assignments`, `QuizSessions`, `Results`, `Analytics`, `Leaderboards`, `WebSockets`), then by **feature** (plural resource name, e.g. `QuizReviews` under `Quizzes`).

| Layer | Path pattern | Examples |
|---|---|---|
| Domain entities & events | `backend/QuizMate.Domain/<Area>/Entities/` and `DomainEvents/` | `QuizReview.cs`, `QuizReview.Partial.cs`, `ResultSubmittedDomainEvent.cs` |
| Domain repositories | `backend/QuizMate.Domain/<Area>/Repositories/` | `IQuizReviewRepository.cs` |
| Contracts DTOs | `backend/QuizMate.Contracts/<Feature>/{Requests,Responses}/` | `SubmitQuizReviewRequest.cs`, `QuizReviewResponse.cs` |
| Application commands & queries | `backend/QuizMate.Application/<Area>/{Commands,Queries}/<Feature>/` | `QuizReviewCommands.cs`, `QuizReviewCommandService.cs`, `QuizReviewQueries.cs`, `QuizReviewQueryService.cs` |
| Area-shared services | `backend/QuizMate.Application/<Area>/` | `IQuizPermissionChecker.cs`, `IQuizLeaderboardRebuilder.cs`, `QuizQueryExtensions.cs` |
| Domain event handlers | `backend/QuizMate.Application/DomainEventHandlers/` | `ResultSubmittedDomainEventHandler.cs` |
| EF configs & repositories | `backend/QuizMate.Infrastructure/Data/Configurations/<Area>/`, `Repositories/<Area>/` | `QuizReviewConfiguration.cs`, `QuizReviewRepository.cs` |
| API controllers & hubs | `backend/QuizMate.Api/Controllers/`, `Hubs/` | `QuizReviewController.cs`, `WebSocketHub.cs` |

## Placement guardrails

- **Fold Contracts by feature**, not area, because clients consume DTOs by resource. Small nested response types live in their owner's response file.
- **Keep `Common/` domain-agnostic.** `backend/QuizMate.Application/Common/` holds only area-independent helpers (`QueryableExtensions`, `EnumValues`, `ImageFileValidator`). Cross-cutting transport/runtime contracts live in `backend/QuizMate.Application/Abstractions/`.
- **Keep `Domain` free of EF Core and ASP.NET.** Never put `[Table]` or data-annotation attributes on Domain entities (`ReferenceLayoutTests.DomainEntities_HaveNoEfTableAttributes`).
- **Keep `Application` free of `IFormFile`.** Convert uploaded files at the API edge using `FormFileExtensions.ToFileUpload()` (`backend/QuizMate.Api/Extensions/FormFileExtensions.cs`) into `FileUpload` (`ReferenceLayoutTests.Application_DoesNotDependOnIFormFile`).

## Read next

- [CQRS](cqrs.md) for dispatcher mechanics and service registration
- [Coding conventions](coding-conventions.md) for naming, formatting, and enum placement
