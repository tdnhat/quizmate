---
kind: pattern
name: domain-event
applies_to: [all]
exemplar: [backend/QuizMate.Domain/Results/DomainEvents/ResultSubmittedDomainEvent.cs, backend/QuizMate.Application/DomainEventHandlers/ResultSubmittedDomainEventHandler.cs]
architecture: architecture/jobs-and-realtime.md
related: [patterns/transaction-boundary, patterns/background-job, patterns/entity-and-repository]
owner: backend team
status: current
updated: 2026-12-10
---

## When

A change in one aggregate must trigger work in another feature or cross the database transaction boundary (e.g., enqueueing an async background job after commit).

## Exemplar

`ResultSubmittedDomainEvent` and `ResultSubmittedDomainEventHandler`: an ID-only `record` raised by `Result.Submit` that parks `UpdateQuizLeaderboardJob` via `IBackgroundJobManager` inside the commit transaction.

## Steps

1. Create `backend/QuizMate.Domain/<Area>/DomainEvents/<Entity><PastTenseFact>DomainEvent.cs` as `public sealed record <Name>(...) : IDomainEvent;` carrying primitive IDs/values only — never entity instances (`ReferenceLayoutTests.DomainEvents_AreRecordsCarryingNoEntities`).
2. Raise it from the entity behaviour method via `AddDomainEvent(new <Name>(...))` only when the state change actually occurred.
3. Create `backend/QuizMate.Application/DomainEventHandlers/<Event>Handler.cs` (`internal sealed class ... : IDomainEventHandler<TEvent>`). `AddDomainEventHandlersFromAssembly` registers it automatically.
4. Inside `HandleAsync`, either mutate tracked entities (without calling `SaveChangesAsync`) or enqueue a `BaseJob` via `IBackgroundJobManager`.

## Checks

- `ReferenceLayoutTests.DomainEvents_AreRecordsCarryingNoEntities`
- `ReferenceLayoutTests.DomainEventHandlers_AreNamedAfterTheirEventInOneFolder`

## Gotchas

- **No outbound I/O in domain event handlers:** HTTP, Redis, S3, and SignalR calls inside `HandleAsync` run inside the open `DbTransaction` and cannot roll back or retry safely. Defer them to a `BaseJob` via `IBackgroundJobManager`, which `TransactionalJobFlushInterceptor` holds until commit.
- `UnitOfWorkBase` allows at most `MaxDomainEventRounds = 5` cascading event rounds before throwing to prevent cycles.

## Related

`patterns/background-job`, `patterns/transaction-boundary`, `patterns/realtime-push`.
