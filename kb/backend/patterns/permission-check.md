---
kind: pattern
name: permission-check
applies_to: [all]
exemplar: [backend/QuizMate.Application/Quizzes/IQuizPermissionChecker.cs, backend/QuizMate.Application/Quizzes/QuizPermissionChecker.cs]
architecture: backend/architecture/identity-and-permissions.md
related: [backend/patterns/command-endpoint, backend/patterns/query-endpoint, backend/patterns/errors-and-status-codes]
owner: backend team
status: current
updated: 2026-12-10
---

## When

Enforcing cross-feature resource visibility or management permissions (such as whether a caller may read a quiz or its child reviews/leaderboards).

## Exemplar

`IQuizPermissionChecker` and `QuizPermissionChecker`: an injectable `internal interface : IFeatureService` exposing SQL-composable filters (`GetReadFilter`, `GetReadableQuery`), boolean checks, and throwing guards (`404`/`403`).

## Steps

1. Keep authentication (`[Authorize]`, `[AllowAnonymous]`) and whole-endpoint role gates (`[Authorize(Roles = RoleNames.Admin)]`) on the controller.
2. For rules shared by 2+ features, create `internal interface I<Resource>PermissionChecker : IFeatureService` and `<Resource>PermissionChecker` at the owning area root (`backend/QuizMate.Application/<Area>/`).
3. Inject only read repositories and `ICurrentUser` — **never `IUnitOfWork`**.
4. Provide:
   - `Expression<Func<T, bool>> GetReadFilter()` for SQL composition on `GetQuery()`.
   - `IQueryable<T> GetReadableQuery()` applying the read filter.
   - `Task<bool> CanReadAsync(...)` / `bool CanManage(...)` predicates.
   - `Task EnsureCanReadAsync(...)` (`404 NotFoundException` if hidden) and `EnsureCanManage(...)` (`403 ForbiddenException`).
5. Keep single-feature ownership or eligibility rules (e.g., `review.IsAuthoredBy(userId)`) inside that feature's service.

## Checks

- `./.agents/skills/qm-verify/scripts/check-conventions.sh` verifies no `IUnitOfWork` in `*PermissionChecker.cs`.

## Gotchas

- `ICurrentUser.Id` throws `UnauthorizedException` when unauthenticated; always check `_currentUser.IsAuthenticated` before reading `_currentUser.Id` inside `GetReadFilter()`.
- Return `404` (not `403`) when a private parent resource is hidden from the caller.

## Related

`patterns/query-endpoint`, `patterns/command-endpoint`, `patterns/errors-and-status-codes`.
