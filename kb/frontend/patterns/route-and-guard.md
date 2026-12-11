---
kind: fe-pattern
name: route-and-guard
applies_to: [app-shell]
exemplar: [frontend/src/App.tsx, frontend/src/components/auth/AuthenticatedApp.tsx]
target: "app/router.tsx with RequireAuth, RequireGuest, RequireRole layout routes and lazy feature routes — Frontend V2 plan §5.3"
related: [frontend/patterns/page-and-container]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

Adding, moving or protecting a route.

## Exemplar

`App.tsx` holds public routes under `MainLayout`; `AuthenticatedApp.tsx` is mounted at `/*`, gates on `useAuth()`, and declares every signed-in route under `HomeLayout`.

## Steps

1. Signed-in screen: add `<Route path="/<path>" element={<Page />} />` inside `AuthenticatedApp`. Public screen (including guest play): add it in `App.tsx` under `MainLayout`.
2. Use glossary nouns and existing shapes: `/<resources>`, `/<resources>/:slug`, `/<resources>/:id/<action>`.
3. If the path starts a new top-level segment, add it to `isHomePath` in `frontend/src/layouts/MainLayout.tsx`.
4. Role-restricted screen: check the role in the page and `Navigate` away (as `CategoryManagementPage` does); the backend's `[Authorize(Roles = …)]` is the real guard.
5. Link with `<Link to>` or `navigate()`; pass return targets as `state.from` or `returnUrl`.
6. Run `python3 tools/kb.py generate`; `fe-routes <prefix>` must show the route with the expected gate.

## Checks

- `python3 tools/kb.py fe-routes` lists the path once, with `gate:AuthenticatedApp` for signed-in routes.
- Signed out, the URL redirects to `/login` and returns after login.

## Gotchas

- `layouts/ProtectedRoute.tsx` is unused; do not revive it.
- No catch-all exists inside `AuthenticatedApp`; unknown paths render an empty layout.
- Paths inside `AuthenticatedApp` resolve relative to `/`; a missing leading slash behaves the same.

## Related

- [Page and container](page-and-container.md)
- [Frontend app shell](../areas/app-shell.md)
