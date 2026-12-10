---
kind: pattern
name: transaction-boundary
applies_to: [all]
exemplar: [backend/QuizMate.Infrastructure/Data/UnitOfWorkBase.cs, backend/QuizMate.Infrastructure/Hangfire/TransactionalJobFlushInterceptor.cs]
architecture: architecture/persistence.md
related: [patterns/command-endpoint, patterns/domain-event, patterns/background-job]
owner: backend team
status: current
updated: 2026-12-10
---

## When

Persisting changes in a command service, running multi-save operations, or coordinating domain events and deferred Hangfire jobs with database commits.

## Exemplar

`UnitOfWorkBase<TContext>` (`backend/QuizMate.Infrastructure/Data/UnitOfWorkBase.cs`): single scoped `DbContext` via `IDbFactory`, automatic domain-event transaction loop, `ExecuteTransactionAsync` retry wrapper, and `ux_` -> `409` translation.

## Steps

1. For single-save commands (including those raising `IDomainEvent`), call `await _unitOfWork.SaveChangesAsync(cancellationToken)` once at the end of the command service method. `UnitOfWorkBase` opens a retry-safe transaction automatically when tracked entities carry domain events.
2. For multi-save flows (e.g., needing a generated ID before a second save or mixing EF saves with `ExecuteUpdateAsync`), wrap the work in:
   `await _unitOfWork.ExecuteTransactionAsync(async ct => { ... await _unitOfWork.SaveChangesAsync(ct); }, cancellationToken: cancellationToken);`
3. Load and mutate tracked entities **inside** the `ExecuteTransactionAsync` delegate so execution-strategy retries (`EnableRetryOnFailure`) re-run cleanly after `ChangeTracker.Clear()`.
4. Keep external I/O (SignalR pushes, HTTP calls, `IImageStorage` deletions) outside the transaction, or enqueue a `BaseJob` via `IBackgroundJobManager` so `TransactionalJobFlushInterceptor` holds it until commit.

## Checks

- `./skills/quizmate-backend-change/scripts/check-conventions.sh` checks that `ExecuteTransactionAsync` passes `cancellationToken:` as a named argument (2nd parameter is `IsolationLevel`).

## Gotchas

- Never call `DbContext.Database.BeginTransactionAsync` directly (`EnableRetryOnFailure` rejects manual transactions).
- Never inject `IUnitOfWork` into `*QueryService` or `*PermissionChecker` (`ReferenceLayoutTests.QueryServices_DoNotDependOnTheUnitOfWork`).

## Related

`patterns/domain-event`, `patterns/background-job`, `patterns/ef-migration`.
