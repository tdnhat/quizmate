# Project structure

Every class has one correct home. Find it in the table for its kind, then copy the namespace from the Quiz Reviews file in the same position. The [architecture overview](architecture-overview.md) explains the layer rules.

## Solution layout

```
backend/
├── QuizMate.Api/                    ASP.NET Core host
├── QuizMate.Application/            use cases
├── QuizMate.Contracts/              request and response DTOs
├── QuizMate.Domain/                 entities and domain rules
├── QuizMate.Infrastructure/         EF Core and external services
├── QuizMate.ArchitectureTests/      layer and layout rules
└── QuizMate.IntegrationTests/       API tests against PostgreSQL (Testcontainers)
```

## Feature areas

Code is grouped by **area**, then by **feature**. An area is a business module named after its aggregate root or capability in the plural: `Quizzes`, `QuizSessions`, `Results`, `Leaderboards`, `Categories`, `Account`. A feature is one resource or capability inside the area, named in the plural: `QuizReviews`. A feature that belongs to an aggregate goes in that aggregate's area. Quiz Reviews lives in `Quizzes` because every review belongs to one quiz.

The same area and feature names appear in every project, so a search for `QuizReviews` finds the whole feature.

## Where each kind of class goes

The paths use Quiz Reviews. Replace `Quizzes` with the area and `QuizReviews`/`QuizReview` with the feature.

### QuizMate.Domain

| Kind | Path | Namespace |
| --- | --- | --- |
| Entity | `Quizzes/Entities/QuizReview.cs`, `QuizReview.Partial.cs` | `QuizMate.Domain.Quizzes.Entities` |
| Domain event | `Results/DomainEvents/ResultSubmittedDomainEvent.cs` | `QuizMate.Domain.Results.DomainEvents` |
| Repository interface | `Quizzes/Repositories/IQuizReviewRepository.cs` | `QuizMate.Domain.Quizzes.Repositories` |
| Base types (`IEntityBase`, `EntityBase`, `Entity`, `AuditEntity`, `FullAuditEntity`, `IAggregateRoot`, `IUnitOfWork`, `IRepository<T>`, `IDomainEvent`) | `Common/` | `QuizMate.Domain.Common` |
| Exceptions mapped to status codes | `Exceptions/` | `QuizMate.Domain.Exceptions` |
| Enums, one file per area (`QuizEnums.cs`, `QuizSessionEnums.cs`) | `Enums/` | `QuizMate.Domain.Enums` |
| Constants shared across features or layers, one file per subject (`RoleNames.cs`) | `Constants/` | `QuizMate.Domain.Constants` |

`AppUser` lives in `Domain/Account/Entities` and derives from ASP.NET Core Identity's `IdentityUser<int>`.

### QuizMate.Contracts

| Kind | Path | Namespace |
| --- | --- | --- |
| Request body or query string | `QuizReviews/Requests/SubmitQuizReviewRequest.cs` | `QuizMate.Contracts.QuizReviews.Requests` |
| Response body and its SQL projection | `QuizReviews/Responses/QuizReviewResponse.cs` | `QuizMate.Contracts.QuizReviews.Responses` |
| Shared paging types | `Common/PagingRequest.cs`, `Common/PagingResult.cs` | `QuizMate.Contracts.Common` |

Contracts are folded by feature, not by area, because clients consume them by resource. A nested response type used by only one response lives in that response's file (`QuizRatingCountResponse` in `GetQuizReviewSummaryResponse.cs`).

### QuizMate.Application

| Kind | Path | Namespace |
| --- | --- | --- |
| Command records and handlers | `Quizzes/Commands/QuizReviews/QuizReviewCommands.cs` | `QuizMate.Application.Quizzes.Commands.QuizReviews` |
| Command service | `Quizzes/Commands/QuizReviews/QuizReviewCommandService.cs` | same |
| Query records and handlers | `Quizzes/Queries/QuizReviews/QuizReviewQueries.cs` | `QuizMate.Application.Quizzes.Queries.QuizReviews` |
| Query service | `Quizzes/Queries/QuizReviews/QuizReviewQueryService.cs` | same |
| Feature services and interfaces | `Quizzes/Commands/Quizzes/QuizCommandService.cs`, `Quizzes/Queries/Quizzes/QuizQueryService.cs`, `Quizzes/Commands/QuizReviews/...` | feature namespace |
| Query extensions | `Quizzes/QuizQueryExtensions.cs` | `QuizMate.Application.Quizzes` |
| Permission checker | `Quizzes/IQuizPermissionChecker.cs`, `Quizzes/QuizPermissionChecker.cs` | `QuizMate.Application.Quizzes` |
| Domain event handler | `DomainEventHandlers/ResultSubmittedDomainEventHandler.cs` | `QuizMate.Application.DomainEventHandlers` |
| Messaging & file upload abstractions | `Abstractions/Messaging/`, `Abstractions/FileUpload.cs`, `Abstractions/IFeatureService.cs` | `QuizMate.Application.Abstractions` |
| Queryable helpers | `Common/QueryableExtensions.cs` | `QuizMate.Application.Common` |
| Ports implemented by Infrastructure (`IImageStorage`, `ITokenService`, `IQuizAiService`) | `Interfaces/` | `QuizMate.Application.Interfaces` |
| Registration | `DependencyInjection.cs` | `QuizMate.Application` |

Domain event handlers sit in one folder because an event raised by one area is often handled for another. Finding every reaction to an event is then a single folder search.

### QuizMate.Infrastructure

| Kind | Path | Namespace |
| --- | --- | --- |
| Repository | `Repositories/Quizzes/QuizReviewRepository.cs` | `QuizMate.Infrastructure.Repositories.Quizzes` |
| Repository base | `Repositories/Repository.cs` | `QuizMate.Infrastructure.Repositories` |
| Entity configuration | `Data/Configurations/Quizzes/QuizReviewConfiguration.cs` | `QuizMate.Infrastructure.Data.Configurations.Quizzes` |
| Search translator | `Data/Translators/CaseInsensitiveMethodCallTranslator.cs` | `QuizMate.Infrastructure.Data.Translators` |
| Migration | `Migrations/<timestamp>_<Name>.cs` | `QuizMate.Infrastructure.Migrations` |
| DbFactory & Unit of Work | `Data/IDbFactory.cs`, `Data/DbFactory.cs`, `Data/UnitOfWorkBase.cs` | `QuizMate.Infrastructure.Data` |
| EF Core interceptors | `Data/Interceptors/AuditSaveChangesInterceptor.cs` | `QuizMate.Infrastructure.Data.Interceptors` |
| Registration of persistence and repositories | `DependencyInjection.cs` (`AddInfrastructure` / `AddPersistence`) | `QuizMate.Infrastructure` |

### QuizMate.Api

| Kind | Path | Namespace |
| --- | --- | --- |
| Controller | `Controllers/QuizReviewController.cs` | `QuizMate.Api.Controllers` |
| SignalR hub | `Hubs/` | `QuizMate.Api.Hubs` |
| API extensions (`UseQuizMateApi`, `FormFileExtensions`) | `Extensions/` | `QuizMate.Api.Extensions` |
| Exception mapping, current user | `Infrastructure/` | `QuizMate.Api.Infrastructure` |

### Tests

| Kind | Path |
| --- | --- |
| Integration tests for one controller | `QuizMate.IntegrationTests/Tests/QuizReviewTests.cs` |
| Layer rules | `QuizMate.ArchitectureTests/LayerTests.cs` |
| Layout and naming rules | `QuizMate.ArchitectureTests/ReferenceLayoutTests.cs` |

## One feature, every file

```
QuizMate.Domain/Quizzes/
├── Entities/QuizReview.cs
├── Entities/QuizReview.Partial.cs
└── Repositories/IQuizReviewRepository.cs

QuizMate.Contracts/QuizReviews/
├── Requests/SubmitQuizReviewRequest.cs
├── Requests/UpdateQuizReviewRequest.cs
├── Responses/QuizReviewResponse.cs
└── Responses/GetQuizReviewSummaryResponse.cs

QuizMate.Application/Quizzes/
├── Commands/QuizReviews/QuizReviewCommands.cs
├── Commands/QuizReviews/QuizReviewCommandService.cs
├── Queries/QuizReviews/QuizReviewQueries.cs
└── Queries/QuizReviews/QuizReviewQueryService.cs

QuizMate.Infrastructure/
├── Data/Configurations/Quizzes/QuizReviewConfiguration.cs
├── Migrations/20261209041657_AddQuizReviews.cs
└── Repositories/Quizzes/QuizReviewRepository.cs

QuizMate.Api/Controllers/QuizReviewController.cs
QuizMate.IntegrationTests/Tests/QuizReviewTests.cs
```

Shared edits for Quiz Reviews: one line each in `Application/DependencyInjection.cs` for the two services (or automatic scanning via `IFeatureService`). For a cross-transaction feature, see [Quiz Leaderboard](reference-implementation.md#quiz-leaderboard-crossing-the-transaction-boundary), which adds `Domain/Results/DomainEvents/ResultSubmittedDomainEvent.cs`, `Application/DomainEventHandlers/ResultSubmittedDomainEventHandler.cs`, `Application/Leaderboards/`, `Infrastructure/Caching/Service/RedisLeaderboardStore.cs`, and `Api/Controllers/QuizLeaderboardController.cs`.

## Placement rules

- **Split commands from queries at the folder level.** A command service may read. A query service may never write and never depends on `IUnitOfWork`. `ReferenceLayoutTests` checks both.
- **One service per side per feature.** `QuizReviewCommandService` and `QuizReviewQueryService`. When a service passes roughly 300 lines or mixes unrelated rules, split the feature, not the service, into two features with their own folders.
- **Share by area, not by "Common".** Keep shared application code in its area — including shared area permission checkers implementing `IFeatureService` such as `IQuizPermissionChecker` — and keep feature-specific checks in the feature service. `Common` folders hold only area-independent helpers such as paging.
- **Keep response selections on their DTOs.** A response in Contracts can reference its Domain entity for `GetSelection()`. Application owns the query.
- **Keep generated and configuration code out of entities.** No EF attributes on new entities. Column names, keys and indexes live in the `IEntityTypeConfiguration`.
