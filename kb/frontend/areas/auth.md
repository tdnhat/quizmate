---
kind: fe-area
area: auth
routes: ["/login", "/register"]
backend_areas: [account]
exemplar: frontend/src/features/auth/components/login/LoginForm.tsx
target: "features/account (login, register) and shared/auth (token storage, session query, guards) — Frontend V2 plan §5.3"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

Sign-in, registration and the current-user session every other area reads through `useAuth()`.

## Layout

- `frontend/src/features/auth/api/index.ts`: `authApi.login`, `register`, `getCurrentUser`.
- `frontend/src/features/auth/contexts/AuthContext.tsx`: `AuthProvider` (user, `isAuthenticated`, `isLoading`, `token`, `login`, `register`, `logout`).
- `frontend/src/features/auth/hooks/useAuthQuery.ts` (`["auth"]` → `GET auth/me` when a token exists), `useAuthMutations.ts`, `useAuth.ts`.
- Forms: `components/login/LoginForm.tsx`, `components/register/RegisterForm.tsx`, field components under `components/shared/fields/`, schemas in `schemas/`.
- `frontend/src/features/auth/utils/index.ts`: password rules, `getAccountConflict` (409 `code` → field), `handleRegisterError`.

## Data and state

Token in `localStorage["token"]`. `login` stores it, sets the user, writes the unused key `["currentUser"]`, invalidates `["auth"]`, then navigates to the redirect URL or `/home`. `logout` removes the token and the `["auth"]` query.

## Routes and access

`/login` and `/register` sit under `AuthLayout`; signed-in users are redirected away by the form's effect, not by a guard. `returnUrl` from `/join/<code>` is honoured.

## Hazards

- Backend returns a flat `UserResponse` (login) and `RegisterResponse {username, email, token}`; the frontend types expect `{token, user}`. Fix types and context together (`python3 tools/kb.py show Account.Login`).
- `useAuthMutations` rethrows a generic "Invalid credentials" from `onError`; read the `ProblemDetails` instead.
- `frontend/src/api/user.ts` duplicates `GET auth/me` and is unused.

## V2 target

`useSession()` over `GET auth/me`, token helpers in `shared/auth`, route guards instead of in-form redirects; login and register move into `features/account` with settings.

## Read next

- [Zod form pattern](../patterns/zod-form.md)
- [Backend account area](../../areas/account.md)
