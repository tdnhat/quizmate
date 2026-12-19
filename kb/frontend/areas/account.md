---
kind: fe-area
area: account
routes: ["/login", "/register", "/settings"]
backend_areas: [account]
exemplar: frontend/src/features/account/containers/login.container.tsx
target: "features/account (login, register, settings)"
owner: frontend
status: as-built
updated: 2026-12-19
---

## Owns

The persona container owns form state, grade-specific favorites and unsaved changes. Home shares the student profile mutation and refreshes the session after save or dismissal. StudentSettingsView and TeacherSettingsView render the forms.

Signing in, registering, and the signed-in user's settings: profile, avatar, password and Developer mode. Students can enable Arcade in Settings. The preference is stored in this browser under `quizmate.development-mode.<userId>` and takes effect immediately across tabs. Blocked storage limits the choice to the current page lifetime. The session itself (token, current user, guards) is not here; it lives in `frontend/src/shared/auth/` because every feature reads it.

## Layout

- Routes: `LoginPage`, `RegisterPage`, `SettingsPage` in `frontend/src/features/account/lazy.ts`.
- Containers: `frontend/src/features/account/containers/login.container.tsx`, `register.container.tsx`, `settings.container.tsx`.
- Views: `login-form.view.tsx`, `register-form.view.tsx`, `profile-section.view.tsx`, `password-section.view.tsx` under `frontend/src/features/account/views/`.
- API: `frontend/src/features/account/api/account.api.ts` (`accountApi`) calls `Account.Login`, `Account.Register`, `Account.GetMe`, `Account.UpdateProfile`, `Account.UploadAvatar`, `Account.DestroyAvatar`, `Account.ChangePassword`.
- Schemas: `frontend/src/features/account/configurations/account.schemas.ts`; copy in `messages.const.ts` next to it.
- `frontend/src/shared/auth/return-url.utility.ts` resolves the post-login target from `?returnUrl=` (relative paths only) or `?joinCode=`.

## Data and state

- No key factory of its own: mutations in `frontend/src/features/account/hooks/account.queries.ts` invalidate `sessionKeys.me()` from `frontend/src/shared/auth/session.queries.ts`.
- Login and register call `useSession().setSession(token, user)`, which stores the token and seeds the `["session", "me"]` query.
- Forms are react-hook-form + zod; server errors (400 field errors, 409 `DuplicateEmail`/`DuplicateUserName`) are mapped with `applyApiFormErrors` from `frontend/src/shared/forms/use-api-form-errors.ts`. Settings reports other failures through `notify.error`.
- Realtime: none.

## Routes and access

`/login` and `/register` sit under `RequireGuest` + `AuthLayout`; a signed-in user is sent on. `/settings` sits under `RequireAuth` + `AppLayout`. For a 401, [httpClient](../../../frontend/src/shared/api/http-client.ts) invokes the session handler only for non-guest requests with a stored access token and no handling already in progress. [UnauthorizedBridge](../../../frontend/src/app/route-providers.tsx) clears the session and redirects to login with a return URL, except on the upgrade completion page where it skips redirection.

## Hazards

- Login and register responses are flat `UserResponse` objects that carry `token`; do not read `result.user`.
- Never check e-mail or user-name uniqueness on the client; submit and map the 409.

## V2 target

Keep the sign-in, register and settings rows of the verification table (`VERIFICATION.md` in `frontend/`) current.

## Read next

- [Zod form pattern](../patterns/zod-form.md)
- [Route and guard pattern](../patterns/route-and-guard.md)
- [Backend account area](../../areas/account.md)
