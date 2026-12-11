---
kind: architecture
title: CQRS dispatch and feature services
status: as-built
owner: backend team
updated: 2026-12-10
related: [architecture/layering, architecture/overview, patterns/command-endpoint, patterns/query-endpoint]
---

## Dispatchers and messages

QuizMate uses in-house dispatchers in `backend/QuizMate.Application/Abstractions/Messaging/` rather than MediatR. There are no pipeline behaviours; validation, permission checks, and transaction handling remain explicit in feature services.

- **Messages:** `ICommand<TResponse>`, `ICommand` (extends `ICommand<Unit>`), and `IQuery<TResponse>`. Commands and queries are immutable C# `record` types carrying data only (`LayerTests.CommandsAndQueries_AreRecordsCarryingOnlyData`).
- **Dispatch:** Controllers and `WebSocketHub` inject only `ICommandDispatcher`, `IQueryDispatcher`, and optionally `ILogger<T>` (`LayerTests.ControllersAndHubs_InjectOnlyDispatchers`). Actions call `_commandDispatcher.SendAsync(...)` or `_queryDispatcher.QueryAsync(...)`.
- **Handlers:** Every command and query has exactly one handler (`LayerTests.EveryCommandAndQuery_HasExactlyOneHandler`), placed in the same file and namespace as its record (`<Feature>Commands.cs` or `<Feature>Queries.cs`), named `<Message>Handler`, and forwarding to one method on its feature service interface.

## Feature services and registration

`backend/QuizMate.Application/DependencyInjection.cs` (`AddApplication()`) scans the Application assembly:

1. `AddScopedServicesFromAssembly<IFeatureService>` registers every non-abstract class implementing a single `internal interface : IFeatureService` as Scoped. Implementing zero or multiple `IFeatureService` sub-interfaces throws at startup.
2. `AddScopedServicesFromAssembly<IRealtimePusher>` registers realtime pushers by their interface.
3. `AddHandlersFromAssembly` registers every `ICommandHandler<,>` and `IQueryHandler<,>`.
4. `AddDomainEventHandlersFromAssembly` registers every `IDomainEventHandler<>`.
5. `AddJobsFromAssembly` registers every concrete `BaseJob` subclass as Scoped.

## Read/write separation

- **Command side:** `<Feature>CommandService` implements `internal interface I<Feature>CommandService : IFeatureService`. It validates existence (`404`), access/eligibility (`403`), and conflicts (`409`), mutates entities through behaviour methods, and commits through `IUnitOfWork`.
- **Query side:** `<Feature>QueryService` implements `internal interface I<Feature>QueryService : IFeatureService`. It enforces read access first, composes EF Core LINQ on `GetQuery()`, projects via `DTO.GetSelection()`, and **never** injects `IUnitOfWork` (`ReferenceLayoutTests.QueryServices_DoNotDependOnTheUnitOfWork`).
- **Public Hangfire job dependencies:** Because Hangfire `BaseJob` classes are `public` with `public` constructors, any Application helper injected into a job (such as `IQuizLeaderboardManager`, `IQuizLeaderboardEntryProvider`, `IQuizPublishExecutor`) must be a `public interface` without `: IFeatureService` and registered explicitly in `AddApplication()` to avoid `CS0051`/`CS0061`.

## Read next

- [Command endpoint pattern](../patterns/command-endpoint.md)
- [Query endpoint pattern](../patterns/query-endpoint.md)
- [Permission check pattern](../patterns/permission-check.md)
