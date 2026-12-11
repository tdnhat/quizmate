---
kind: fe-area
area: app-shell
routes: ["/*", "/404"]
backend_areas: []
exemplar: frontend/src/components/auth/AuthenticatedApp.tsx
target: "app/ (app.tsx, router.tsx, query-client.ts) and layouts/ — Frontend V2 plan §6"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

The provider stack, the route tree, the layouts and the auth gate. Not a feature: it composes them.

## Layout

- `frontend/src/main.tsx`: `QueryClient` defaults, `BrowserRouter`, then `AuthProvider`, `CategoriesProvider`, `QuizzesProvider` around `App`.
- `frontend/src/App.tsx`: public routes and the `/*` mount.
- `frontend/src/components/auth/AuthenticatedApp.tsx`: the signed-in route table.
- `frontend/src/layouts/MainLayout.tsx` (fixed navbar, `<Toaster>`, top padding for a hardcoded list of path prefixes), `frontend/src/layouts/HomeLayout.tsx` (sidebar), `frontend/src/layouts/AuthLayout.tsx`.
- Navbar and sidebar: `frontend/src/components/shared/components/Navbar/Navbar.tsx`, `frontend/src/components/shared/components/sidebar/AppSidebar.tsx`. The navbar also hosts quiz-studio's create dialog and quiz-sessions' join-code entry.

## Data and state

None of its own; it reads `useAuth()` for the gate and the navbar profile.

## Routes and access

`python3 tools/kb.py fe-routes` prints the table. `AuthenticatedApp` is the only gate: loader while auth loads, `Navigate` to `/login` with `state.from` when signed out. There is no role guard and no catch-all inside the signed-in table.

## Hazards

- `frontend/src/layouts/ProtectedRoute.tsx` is unused; do not wire new routes to it.
- A new top-level signed-in path must also be added to `MainLayout`'s `isHomePath` list or its content sits under the fixed navbar.
- `<Toaster>` exists only in `MainLayout`; toasts raised on the landing page are lost.
- Root providers fetch categories and quizzes on every page, the landing page included.

## V2 target

`app/router.tsx` with `RequireAuth`, `RequireGuest` and `RequireRole` layout routes, lazy feature routes, a not-found and a forbidden page, one root `<Toaster>` and an error boundary (plan §5.3, §6). Route paths stay as they are.

## Read next

- [Route and guard pattern](../patterns/route-and-guard.md)
- [Auth area](auth.md)
