---
kind: architecture
title: Architecture overview
status: as-built
owner: backend team
updated: 2026-12-21
related: [architecture/layering, architecture/cqrs, architecture/domain-model, architecture/persistence, architecture/decisions]
---

## Principles

1. **One use case, one path.** Requests follow: controller or hub -> dispatcher -> handler -> feature service -> domain entity and repositories -> `IUnitOfWork`. Nothing skips a step or adds speculative middleware.
2. **Thin edges, explicit middle.** Controllers and `WebSocketHub` bind transport inputs and dispatch commands or queries. Handlers forward to one service method. Feature services own use-case orchestration and access checks; entities own state invariants.
3. **The domain owns its state.** Entities mutate only through business-named methods with `private` setters. Invariants are validated where state changes.
4. **The use case owns the commit.** Repositories read and stage changes without saving. Command services commit once via `IUnitOfWork.SaveChangesAsync` or `ExecuteTransactionAsync`.
5. **Reads are projections.** Query services filter, sort, aggregate, and page in SQL, projecting directly via `DTO.GetSelection()`. They never inject `IUnitOfWork`.
6. **Access is checked in the use case.** Attributes guard authentication and admin-only routes; Application services and `IQuizPermissionChecker` enforce visibility and ownership.
7. **Conventions over configuration.** Assembly scanning registers handlers, domain event handlers, `IFeatureService` implementations, `IRealtimePusher` implementations, `BaseJob` classes, repositories, and `IEntityTypeConfiguration<T>`.
8. **No speculative abstractions.** No MediatR, no AutoMapper, no generic CRUD services, and no pipeline behaviours.

## Request flow

```text
HTTP POST /api/results
  │ [ApiController] validates SubmitResultRequest (DataAnnotations) -> 400 ValidationProblemDetails
  ▼
ResultController.SubmitQuiz             dispatches SubmitResultCommand
  ▼ ICommandDispatcher.SendAsync
SubmitResultCommandHandler              forwards to IResultCommandService.SubmitAsync
  ▼
ResultCommandService.SubmitAsync        checks quiz visibility, grades via Result.Submit(...)
  │  IRepository.Add(result)            Result raises ResultSubmittedDomainEvent
  ▼ IUnitOfWork.SaveChangesAsync
UnitOfWorkBase<ApplicationDbContext>    transaction -> save -> dispatch event -> enqueue UpdateQuizLeaderboardJob
  │                                     COMMIT -> TransactionalJobFlushInterceptor moves job to EnqueuedState
  ▼
201 Created + Location + id
```

Exceptions propagate unchanged to `ApiExceptionHandler` (`backend/QuizMate.Api/Infrastructure/ApiExceptionHandler.cs`), which emits RFC 7807 `ProblemDetails` with `traceId`.

## Startup and host pipeline

`backend/QuizMate.Api/Program.cs` calls `AddInfrastructure()`, `AddApplication()`, `AddQuizMateApi()`, `InitializeInfrastructureAsync()`, and `UseQuizMateApi()`. `InitializeInfrastructureAsync()` validates database, JWT, and image storage settings, applies EF migrations, and initializes storage buckets when configured.

`UseQuizMateApi()` (`backend/QuizMate.Api/Extensions/WebApplicationExtensions.cs`) orders: `UseForwardedHeaders` -> `UseExceptionHandler` -> Swagger (Development) / `UseHsts` -> security headers -> `UseHttpsRedirection` -> `UseCors` -> `UseRouting` -> `MapHub<WebSocketHub>` -> `UseAuthentication` -> `UseAuthorization` -> Hangfire dashboard (Development) -> `/health/ready` -> `MapControllers`.

## Outbound calls

Calls to the AI service are signed by `QuizAiServiceHmacHandler` when `QuizAiService:ApiKey` and `QuizAiService:SecretKey` are set: `X-Api-Key`, `X-Timestamp` (Unix seconds) and `X-HMAC-Signature`, the upper-case hex HMAC-SHA256 of `{timestamp}.{raw body}`. The AI service must recompute it over the raw body, compare in constant time and reject timestamps more than 300 seconds away. The [local mock](../../dev/mock-ai-service/server.py) does exactly that, so docker compose exercises the whole check.

Tracing is off until `Tracing:Url` names an OTLP collector (`Tracing:Protocol` `Grpc` or `HttpProtobuf`). It records incoming requests (not OPTIONS or `/health`), outbound HTTP and PostgreSQL commands, and outbound requests carry `traceparent`.

## Read next

- [Layering](layering.md) for project dependencies and folder placement
- [CQRS](cqrs.md) for dispatchers, handlers, and feature services
- [Domain model](domain-model.md) for base entities, partial classes, and lazy loading
- [Persistence](persistence.md) for Unit of Work, EF Core, Redis, and raw SQL rules
