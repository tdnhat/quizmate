---
kind: pattern
name: query-endpoint
applies_to: [all]
exemplar: [backend/QuizMate.Application/Quizzes/Queries/QuizReviews/QuizReviewQueries.cs, backend/QuizMate.Application/Quizzes/Queries/QuizReviews/QuizReviewQueryService.cs, backend/QuizMate.Contracts/QuizReviews/Responses/QuizReviewResponse.cs]
architecture: architecture/cqrs.md
related: [patterns/command-endpoint, patterns/pagination, patterns/permission-check, patterns/integration-test]
owner: backend team
status: current
updated: 2026-12-10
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

## Checks

- `./skills/quizmate-backend-change/scripts/check-conventions.sh`
- `ReferenceLayoutTests.QueryServices_DoNotDependOnTheUnitOfWork` (when tests are requested)

## Gotchas

- Never materialize entities and map them in memory with LINQ-to-Objects; `LayerTests.Contracts_HoldDataTypesAndSelections` forbids helper methods other than `GetSelection()` on Contract types.
- Always allocate a fresh `Expression.Parameter` if combining expression trees; never reuse an inner lambda parameter.

## Related

`patterns/pagination`, `patterns/permission-check`, `patterns/command-endpoint`, `patterns/integration-test`.
