---
kind: fe-pattern
name: route-and-guard
applies_to: [app-shell]
exemplar: [frontend/src/app/router.tsx, frontend/src/shared/auth/guards.tsx]
target: "layout-route guards and lazy feature routes"
related: [frontend/patterns/page-and-container]
owner: frontend
status: as-built
updated: 2026-12-25
---

## When

Adding a route or changing access rules.

## Steps

1. Add the path or builder to `frontend/src/config/routes.ts` (`APP_ROUTES`).
2. Lazy-import the screen in `frontend/src/app/router.tsx` under `AppShell` or `FocusedLayout`.
3. Wrap protected routes with `RequireAuth`, guest routes with `RequireGuest`, and role-gated routes with `RequireRole`.
4. Update [navigation config](../../../frontend/src/layouts/nav-config.ts) when adding sidebar/bottom-tab entries.
5. Run `python3 -B tools/kb.py generate` and verify with `check` and `check-docs`.
