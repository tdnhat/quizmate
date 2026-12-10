---
kind: architecture
title: Identity, authentication, and permissions
status: as-built
owner: backend team
updated: 2026-12-10
related: [architecture/api-endpoints, architecture/overview, patterns/permission-check, patterns/errors-and-status-codes]
---

## Authentication and JWT

`backend/QuizMate.Api/DependencyInjection.cs` (`AddApiAuthentication`) configures ASP.NET Core Identity (`AppUser`, `IdentityRole<int>`) with JWT Bearer as the default scheme:

- **Token validation:** Validates issuer, audience, HMAC signing key (`JwtSettings`), and requires `TokenService.IdVersionClaim` (`TokenService.IdVersion`) plus a positive integer `ClaimTypes.NameIdentifier`.
- **SignalR token extraction:** `OnMessageReceived` reads the `access_token` query-string parameter **only** when the request path starts with `/hubs/websocket`.
- **Password policy:** Minimum 8 characters with digit, lowercase, uppercase, and non-alphanumeric character.
- **Multi-role resolution:** Users may hold multiple roles (e.g., `User` + `Admin`). Use `AccountRoleExtensions.ResolvePrimaryRole()` (`backend/QuizMate.Application/Account/AccountRoleExtensions.cs`) rather than `roles.FirstOrDefault()`.

## Current user (`ICurrentUser`)

`HttpCurrentUser` (`backend/QuizMate.Api/Infrastructure/HttpCurrentUser.cs`) implements `ICurrentUser` (`backend/QuizMate.Application/Abstractions/ICurrentUser.cs`) by reading claims from `IHttpContextAccessor` without querying the database.

- Accessing `ICurrentUser.Id` when unauthenticated throws `UnauthorizedException` (`401`).
- Shared filters callable on anonymous routes (such as `IQuizPermissionChecker.GetReadFilter()`) must inspect `_currentUser.IsAuthenticated` before reading `_currentUser.Id`.

## Authorization and resource access

1. **Entry-point attributes:** Place `[Authorize]` on controllers or actions requiring login, `[AllowAnonymous]` on public read actions, and `[Authorize(Roles = RoleNames.Admin)]` when an entire endpoint is admin-only. Never place mixed rules ("owner or admin") in attributes.
2. **Cross-feature resource rules:** Use an injectable `internal interface I<Resource>PermissionChecker : IFeatureService` (exemplar: `IQuizPermissionChecker` in `backend/QuizMate.Application/Quizzes/IQuizPermissionChecker.cs`). Permission checkers inject read-only repositories and `ICurrentUser` — **never `IUnitOfWork`** — and expose:
   - SQL-composable visibility filters (`GetReadFilter()`, `GetReadableQuery()`)
   - Boolean predicates (`CanReadAsync`, `CanManage`)
   - Throwing guards (`EnsureCanReadAsync`, `EnsureCanManage`)
3. **404 vs 403 semantics:** Private resources hidden from the caller return `404 NotFoundException` (do not leak existence). Authenticated callers who can read a parent resource but lack permission/eligibility to mutate or act on it receive `403 ForbiddenException`.
4. **Single-feature rules:** Ownership or eligibility checks used by only one feature (`QuizReview.IsAuthoredBy`, session host checks) remain inside that feature's command/query service.

## Read next

- [Permission check pattern](../patterns/permission-check.md)
- [Errors and status codes pattern](../patterns/errors-and-status-codes.md)
- [Account area](../areas/account.md)
