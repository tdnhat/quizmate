---
kind: pattern
name: errors-and-status-codes
applies_to: [all]
exemplar: [backend/QuizMate.Api/Infrastructure/ApiExceptionHandler.cs, backend/QuizMate.Domain/Exceptions/ConflictException.cs]
architecture: backend/architecture/api-endpoints.md
related: [backend/patterns/command-endpoint, backend/patterns/permission-check, backend/patterns/transaction-boundary]
owner: backend team
status: current
updated: 2026-12-10
---

## When

Throwing or mapping domain, validation, concurrency, or access errors across Application, Domain, and Infrastructure.

## Exemplar

`ApiExceptionHandler` (`backend/QuizMate.Api/Infrastructure/ApiExceptionHandler.cs`): central RFC 7807 `ProblemDetails` mapping with `traceId` and structured extensions (`code`, `errors`).

## Steps

1. Use DataAnnotations (`[Required]`, `[Range]`, `[MaxLength]`) on Contracts `*Request` DTOs so `[ApiController]` emits `400 ValidationProblemDetails` automatically.
2. Throw typed exceptions from `backend/QuizMate.Domain/Exceptions/` at the owning layer:
   - `BadRequestException` (`400`): entity invariant failure or invalid enum/parameter value.
   - `UnauthorizedException` (`401`): unauthenticated access (`HttpCurrentUser.Id`).
   - `ForbiddenException` (`403`): authenticated caller lacks ownership/role/eligibility.
   - `NotFoundException` (`404`): missing entity or unreadable private parent.
   - `ConflictException` (`409`): pre-checked duplicate/state conflict (or `AccountConflictException` with `code`).
   - `TooManyRequestsException` (`429`): rate limit exceeded (`Retry-After` header set).
   - `QuizPublishValidationException` (`400`): multi-item publish validation (`errors` extension).
3. Let `UnitOfWorkBase` translate PostgreSQL `ux_*` unique violations (`23505`) and `ApiExceptionHandler` translate `DbUpdateConcurrencyException` (`xmin`) to `409 Conflict` and client-aborted `OperationCanceledException` to `499`.

## Checks

- Integration test `Failure cases` and `Validation cases` assert exact status codes with `ShouldHaveStatus` and `errors` keys.

## Gotchas

- Never catch exceptions in `QuizMate.Application` just to rethrow a different status code; throw the right domain exception at the failure site or enforce via `ux_` index.
- Error messages are English sentences ending with a period; clients rely on status codes (plus `code`/`errors` where documented), not message text.

## Related

`patterns/command-endpoint`, `patterns/transaction-boundary`, `patterns/permission-check`.
