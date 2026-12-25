---
kind: area
area: account
route_prefix: api/auth
style: cqrs
test_project: backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj
exemplar: backend/QuizMate.Application/Account/Commands/Auth/AuthCommandService.cs
owner: backend team
status: current
updated: 2026-12-21
---

## Learning preferences

Student profile updates validate favorite subject IDs against active subjects in the selected grade. Omitted preferences persist on same-grade edits. Changing grade clears old selections. The dismissal flag suppresses optional setup. Migration AddLearningPreferences adds nullable integer[] and a false-by-default boolean. Downgrading drops both preferences.

## Vietnam defaults

Student profiles resolve the curriculum from a supplied grade or default to active VN-MOET. Successful login repairs missing student curricula. Existing choices and explicit locales survive. New accounts default to vi-VN.

## Owns

Sign-in failures are counted by normalized identifier and IP. S3 avatars are static WebP up to 512 px. Old images are deleted asynchronously via Hangfire or a volatile local queue.

User registration, JWT login, current user profile reads/updates, password changes, and avatar uploads/deletions under `AccountController` (`backend/QuizMate.Api/Controllers/AccountController.cs`).

## Layout and features

- **Domain:** `backend/QuizMate.Domain/Account/Entities/AppUser.cs` and `AppUser.Partial.cs`. `AppUser` derives from `IdentityUser<int>` (the one exception to `EntityBase`) and keeps `protected` parameterless ctor + `virtual` navigations for lazy-loading proxies.
- **Application:** Split into `Auth` (`backend/QuizMate.Application/Account/Commands/Auth/`) and `Profile` (`backend/QuizMate.Application/Account/Commands/Profile/`, `backend/QuizMate.Application/Account/Queries/Profile/`), plus `AccountRoleExtensions` (`ResolvePrimaryRole`), `IdentityResultExtensions`, and `IAccountUserProvider` (`backend/QuizMate.Application/Account/IAccountUserProvider.cs`), which loads the current `AppUser` (`401` if deleted) and builds `UserResponse` with a fresh token for login and `GetMe`.
- **Family (`FamilyController`):** `backend/QuizMate.Application/Account/Commands/Family/FamilyCommandService.cs` handles invite codes, accepting them and revoking links; `ManagedChildCommandService.cs` creates managed child accounts, resets their passwords and runs the upgrade by email. Accepting an invite hits the `CodeRedemption` rate limit (20 per user per 15 minutes) and an upgrade email hits `ChildUpgradeEmail` (5 per parent per hour). The upgrade email is sent inline, never through Hangfire, so the raw token stays out of job storage.
- **Contracts:** `backend/QuizMate.Contracts/Account/{Requests,Responses}/` (`RegisterRequest`, `LoginRequest`, `UpdateProfileRequest`, `ChangePasswordRequest`, `UserResponse`, `RegisterResponse`, `AvatarResponse`).

## Persistence

Stored in `AspNetUsers` (`ApplicationDbContext`) configured by `backend/QuizMate.Infrastructure/Data/Configurations/Account/AppUserConfiguration.cs` and `RoleSeedConfiguration.cs`.

- `ux_asp_net_users_normalized_email` and `ux_asp_net_users_normalized_user_name` enforce unique email/username races (`AccountUniquenessSaveChangesInterceptor` maps violations to `AccountConflictException` -> `409 Conflict` with `code: DuplicateEmail` or `DuplicateUserName`).
- Registration wraps user creation and default role assignment inside `IUnitOfWork.ExecuteTransactionAsync`.

## Jobs and realtime

`OnDeleteAvatarImageJob` (`backend/QuizMate.Application/Account/Jobs/OnDeleteAvatarImageJob.cs`) deletes retired avatar images via `IImageStorage` after profile updates/removals commit. With Hangfire disabled the [bounded queue](../../../backend/QuizMate.Infrastructure/Hangfire/AvatarCleanupQueue.cs) can lose pending deletions on restart.

## Permissions

- `Register` and `Login` are anonymous; `GetMe`, `UpdateProfile`, `ChangePassword`, `UploadAvatar`, and `DestroyAvatar` require `[Authorize]`.
- Uses `ICurrentUser.Id` (`HttpCurrentUser`) rather than trusting request body user IDs; never loads `AppUser` just to check identity on other areas.

## Run and test

- Integration suite: `backend/QuizMate.IntegrationTests/Tests/AuthTests.cs` (`dotnet test backend/QuizMate.IntegrationTests --filter AuthTests`).

## Hazards

- Users can hold multiple roles (`User` + `Admin`). Always use `AccountRoleExtensions.ResolvePrimaryRole()` rather than `FirstOrDefault()`.
- `UserManager<AppUser>` methods do not accept `CancellationToken`; `ProfileCommandService` checks `cancellationToken.ThrowIfCancellationRequested()` before invoking them.
- `UserManager` calls that rotate the security stamp (`ChangePasswordAsync`, `AddToRoleAsync`, `UpdateSecurityStampAsync`) revoke the user's existing tokens; invalidate `IUserSecurityStampCache` and hand back a fresh token (`ChangePassword` returns `UserResponse`).
- Avatar uploads validate file signatures with `ImageFileValidator` before sending to `IImageStorage`.

## Read next

- [Identity and permissions](../architecture/identity-and-permissions.md)
- [Transaction boundary pattern](../patterns/transaction-boundary.md)
