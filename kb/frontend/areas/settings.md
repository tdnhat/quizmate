---
kind: fe-area
area: settings
routes: ["/settings"]
backend_areas: [account]
exemplar: frontend/src/features/settings/components/ProfileSection.tsx
target: "features/account (settings) — Frontend V2 plan §6"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

The signed-in user's profile (display name, username, email, phone), avatar upload/removal and password change.

## Layout

- `frontend/src/pages/home/SettingsPage.tsx` wraps `SettingsProvider` around the two sections.
- `frontend/src/features/settings/api/settingsApi.ts`: `updateProfile` (`PUT auth/me`), `changePassword`, `uploadAvatar`, `deleteAvatar`.
- `frontend/src/features/settings/hooks/useSettingsMutations.ts`: four mutations, toasts, `["auth"]` invalidation; password change stores the new token it returns.
- `frontend/src/features/settings/components/ProfileSection.tsx` (455 lines) and `PasswordSection.tsx` (312 lines): react-hook-form + zod from `schemas/settingsSchema.ts`.

## Data and state

Reads the user from `useAuth()`; every successful mutation invalidates `["auth"]` so the navbar and context refresh.

## Routes and access

`/settings`, signed-in only (through `AuthenticatedApp`).

## Hazards

- Both sections exceed 300 lines and mix form, upload and layout; split into a container and views when changing them.
- `ChangePassword` returns a new token; keep storing it, or the next request is a 401 and a forced logout.
- Avatar upload is `multipart/form-data`; do not send it through a JSON helper.

## V2 target

Settings join login and register in `features/account`, with `FormField` wrappers and `useApiFormErrors` mapping `ValidationProblemDetails.errors` to fields.

## Read next

- [Zod form pattern](../patterns/zod-form.md)
- [Auth area](auth.md)
