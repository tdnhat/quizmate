---
kind: pattern
name: query-endpoint
applies_to: [all]
exemplar: [backend/QuizMate.Application/Quizzes/Queries/QuizReviews/QuizReviewQueries.cs, backend/QuizMate.Application/Quizzes/Queries/QuizReviews/QuizReviewQueryService.cs, backend/QuizMate.Contracts/QuizReviews/Responses/QuizReviewResponse.cs]
architecture: backend/architecture/cqrs.md
related: [backend/patterns/command-endpoint, backend/patterns/pagination, backend/patterns/permission-check, backend/patterns/integration-test]
owner: backend team
status: current
updated: 2026-12-21
---

## When

Adding or refactoring a read-only HTTP endpoint (detail, filtered/paged list, summary aggregation).

## Exemplar

`GetQuizReviewsQuery` and `QuizReviewQueryService`: SQL-scoped visibility check, deterministic ordering, `ToPagingResultAsync`, and `QuizReviewResponse.GetSelection()`.

## Steps

1. Add response DTO in `backend/QuizMate.Contracts/<Feature>/Responses/<Resource>Response.cs` (`sealed class` or `record`) exposing `public static Expression<Func<TEntity, TResponse>> GetSelection()` for EF Core SQL projection.
2. For paged/filtered lists, accept `PagingRequest` or a subclass in `backend/QuizMate.Contracts/<Feature>/Requests/` and return `PagingResult<TResponse>`.
3. In `backend/QuizMate.Application/<Area>/Queries/<Feature>/<Feature>Queries.cs`, declare `public record Get<Resource><Qualifier>Query(...) : IQuery<TResponse>;` and its `<Message>Handler : IQueryHandler<..., ...>` forwarding to `I<Feature>QueryService`.
4. Define `internal interface I<Feature>QueryService : IFeatureService` and `<Feature>QueryService` injecting only read repositories, permission checkers, and `ICurrentUser` — **never `IUnitOfWork`**.
5. Apply visibility/access filters first in SQL (`IQuizPermissionChecker.EnsureCanReadAsync` or `GetReadFilter()`), order with a deterministic unique tie-breaker (`.ThenBy(e => e.Id)`), and project via `.Select(DTO.GetSelection())` with `.AsNoTracking()` (and `.AsSplitQuery()` for multi-collection projections).
6. Dispatch via `IQueryDispatcher.QueryAsync(...)` in the controller (`[AllowAnonymous]` only when public).

`GET /api/results/{id}` flows through [ResultController](../../../backend/QuizMate.Api/Controllers/ResultController.cs), `GetResultByIdQuery` and [ResultQueryService](../../../backend/QuizMate.Application/Results/Queries/Results/ResultQueryService.cs). The service composes the query on `IResultRepository.GetQuery()`: it filters by result ID and, for regular users, by owner, then projects with `ResultResponse.GetSelection()`. A scoped miss for a regular user runs an existence query to keep the API's distinction between `403` and `404`. [ResultTests](../../../backend/QuizMate.IntegrationTests/Tests/ResultTests.cs) covers owner, admin, other user and unknown ID.

## Checks

- `./.agents/skills/qm-verify/scripts/check-conventions.sh`

## Gotchas

- Never materialize entities and map them in memory with LINQ-to-Objects; Contract types hold no helper methods other than `GetSelection()`.
- Always allocate a fresh `Expression.Parameter` if combining expression trees; never reuse an inner lambda parameter.

## Related

`patterns/pagination`, `patterns/permission-check`, `patterns/command-endpoint`, `patterns/integration-test`.
