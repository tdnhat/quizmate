---
kind: architecture
title: Identity, authentication, and permissions
status: as-built
owner: backend team
updated: 2026-12-10
related: [backend/architecture/api-endpoints, backend/architecture/overview, backend/patterns/permission-check, backend/patterns/errors-and-status-codes]
---

## Authentication and JWT

`backend/QuizMate.Api/DependencyInjection.cs` (`AddApiAuthentication`) configures ASP.NET Core Identity (`AppUser`, `IdentityRole<int>`) with JWT Bearer as the default scheme:

- **Token validation:** Validates issuer, audience, HMAC signing key (`JwtSettings`), and requires `TokenService.IdVersionClaim` (`TokenService.IdVersion`) plus a positive integer `ClaimTypes.NameIdentifier`.
- **Revocation:** `TokenService` (`backend/QuizMate.Infrastructure/Services/TokenService.cs`) embeds the Identity `SecurityStamp` as `TokenService.SecurityStampClaim`. `OnTokenValidated` rejects a token whose stamp no longer matches, via `IUserSecurityStampCache` (`backend/QuizMate.Application/Abstractions/Caching/IUserSecurityStampCache.cs`; Redis, 10-minute TTL, one DB re-read on mismatch). Anything that rotates the stamp (password change, role change) revokes earlier tokens; call `IUserSecurityStampCache.InvalidateAsync` right after so the revocation is immediate, and return a fresh token to the caller.
- **SignalR token extraction:** `OnMessageReceived` reads the `access_token` query-string parameter **only** when the request path starts with `/hubs/websocket`.
- **Password policy:** Minimum 8 characters with digit, lowercase, uppercase, and non-alphanumeric character.
- **Claims:** `ClaimsExtensions.TryGetUserId` (`backend/QuizMate.Api/Extensions/ClaimsExtensions.cs`) is the single user-id parser, shared by `OnTokenValidated` and `HttpCurrentUser`.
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

## Rate limiting

`IRateLimitService` (`backend/QuizMate.Application/Abstractions/Caching/IRateLimitService.cs`) implements Redis fixed windows in `RateLimitService` (`backend/QuizMate.Infrastructure/Caching/Service/RateLimitService.cs`); rules live under `RateLimits` in `RateLimitSettings` (`backend/QuizMate.Infrastructure/Settings/RateLimitSettings.cs`).

- **Policies:** `RateLimitPolicy.LoginFailure` (partitioned by SHA-256 of the normalized email, so keys carry no address) and `RateLimitPolicy.QuizGeneration` (partitioned by user id). Adding a policy means an enum value, a `RateLimitSettings` rule, and a case in `RateLimitService.GetRuleAndKey`.
- **Calls:** `EnsureNotLimitedAsync` peeks without consuming; `HitAsync` consumes and throws past the limit; `ResetAsync` clears the window (successful login). Each check is one atomic Lua script returning count and remaining TTL.
- **Errors:** Exceeding a limit throws `TooManyRequestsException`, mapped to `429` with `Retry-After`. Call it from command services, never from controllers.

## Read next

- [Permission check pattern](../patterns/permission-check.md)
- [Errors and status codes pattern](../patterns/errors-and-status-codes.md)
- [Account area](../areas/account.md)
