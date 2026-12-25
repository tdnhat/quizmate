---
kind: pattern
name: pagination
applies_to: [all]
exemplar: [backend/QuizMate.Application/Common/QueryableExtensions.cs, backend/QuizMate.Contracts/Common/PagingRequest.cs, backend/QuizMate.Contracts/Common/PagingResult.cs]
architecture: backend/architecture/persistence.md
related: [backend/patterns/query-endpoint, backend/patterns/integration-test]
owner: backend team
status: current
updated: 2026-12-10
---

## When

Returning a paged collection from a query endpoint.

## Exemplar

`QueryableExtensions.ToPagingResultAsync` (`backend/QuizMate.Application/Common/QueryableExtensions.cs`): single SQL count + skip/take projection returning `PagingResult<T>`.

## Steps

1. Accept `[FromQuery] PagingRequest request` (or a domain-specific subtype like `ListQuizzesRequest : PagingRequest`) in the controller and pass it to the query record.
2. Apply SQL access filters and search predicates first on `GetQuery()`.
3. Sort deterministically in SQL, always ending with a unique tie-breaker (`.ThenByDescending(e => e.Id)` or `.ThenBy(e => e.Id)`) so page boundaries never drift on ties.
4. Project with `.Select(DTO.GetSelection())` (or `.AsNoTracking()` before projecting) and call `.ToPagingResultAsync(request, cancellationToken)`.
5. Return `PagingResult<TResponse>` (`Items`, `TotalCount`, `Page`, `PageSize`).

## Checks

- Verify `PagingRequest` bounds (`Page >= 1`, `1 <= PageSize <= 100`) are covered in `Validation cases` integration tests.

## Gotchas

- Always order **before** calling `ToPagingResultAsync`; `Skip`/`Take` without a deterministic tie-breaker produces flaky pages.
- Never load all rows into memory and call `.Skip().Take()` with LINQ-to-Objects.

## Related

`patterns/query-endpoint`, `patterns/integration-test`.
