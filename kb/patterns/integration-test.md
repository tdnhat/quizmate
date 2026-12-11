---
kind: pattern
name: integration-test
applies_to: [all]
exemplar: [backend/QuizMate.IntegrationTests/Tests/QuizReviewTests.cs, backend/QuizMate.IntegrationTests/Infrastructure/QuizMateApiFactory.cs]
architecture: architecture/coding-conventions.md
related: [patterns/command-endpoint, patterns/query-endpoint, patterns/errors-and-status-codes]
owner: backend team
status: current
updated: 2026-12-10
---

## When

Adding or updating API, SignalR, Hangfire, or database integration tests in `QuizMate.IntegrationTests`.

## Exemplar

`QuizReviewTests` (`backend/QuizMate.IntegrationTests/Tests/QuizReviewTests.cs`): self-contained API setup, `Happy`/`Failure`/`Validation` regions, typed Contracts assertions, and concurrency race verification.

## Steps

1. Create or update `backend/QuizMate.IntegrationTests/Tests/<Resource>Tests.cs` using file-scoped namespaces and `[Collection("Api")]` (`QuizMateApiFactory` with Testcontainers PostgreSQL and Redis).
2. Group tests into `#region Happy cases`, `#region Failure cases`, and `#region Validation cases`. Name tests `<Action>_<Condition>_<Expected>`.
3. Create setup data (users, classrooms, quizzes) through `TestApi` HTTP helpers; quizzes use the subject, grade and topic that `QuizMateApiFactory` seeds once (`TestApi.SeededSubjectId`) rather than direct DB inserts so tests stay independent and order-agnostic.
4. Assert status codes with `ShouldHaveStatus`, deserialize bodies as Contracts DTOs (`ReadFromJsonAsync<T>`), and assert `errors` keys on `400` validation failures.
5. Verify persisted effects through a fresh DI scope's `ApplicationDbContext` (`AsNoTracking()`) or public `GET` endpoints; add parallel-request concurrency tests for `ux_` indexes and `xmin` row versions.

## Checks

- Run `dotnet test backend/QuizMate.ArchitectureTests` and `dotnet test backend/QuizMate.IntegrationTests` only when explicitly requested (requires Docker for Testcontainers).

## Gotchas

- Preserve existing integration assertions during structural refactors; rename `*_KnownIssue` / `*_KnownGap` tests only when fixing the underlying issue.
- `PlumbingTests.ApiHost_ResolvesEveryHandlerAndJob` already verifies all handlers and `BaseJob` registrations.
- The shared host runs without Hangfire. A test that needs a job to run sends its request through a worker host (`api.WithWebHostBuilder` with `BackgroundJobs:Enabled=true`) and polls for the effect, as `QuizLeaderboardTests` and `AnalyticsTests` do.

## Related

`patterns/command-endpoint`, `patterns/query-endpoint`, `patterns/errors-and-status-codes`.
