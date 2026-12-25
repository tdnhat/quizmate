---
kind: fe-area
area: app-shell
routes: ["/home"]
backend_areas: [account]
exemplar: frontend/src/app/router.tsx
target: "app and layouts"
owner: frontend
status: as-built
updated: 2026-12-25
---

## Owns

Application bootstrap, router table, role-based home dispatching, responsive navigation shells (`AppShell`, `FocusedLayout`), and the dev-only `/__ui` design-system gallery.

## Key files

- `frontend/src/app/providers.tsx` — QueryClient, Toaster, and error boundary (`RootProviders`, `AppRouteError`).
- `frontend/src/app/router.tsx` — lazy React Router table using `RequireAuth`, `RequireGuest`, and `RequireRole`.
- `frontend/src/app/home-dispatcher.tsx` — dispatches `/home` to Student, Parent, Teacher, or Admin dashboard by `activeRole`.
- `frontend/src/app/ui-gallery.page.tsx` — dev-only Light Cyan component gallery (`/__ui`).
- `frontend/src/layouts/app-shell.tsx` — Desktop `256px` sidebar, Tablet `72px` icon rail + drawer, Mobile `56px` topbar + fixed `64px` bottom tab bar. Student home opens the Live code dialog and sends desktop searches to `/quizzes/all?q=…`.
- `frontend/src/layouts/focused-layout.tsx` — distraction-free wrapper for attempts, Live sessions, and Arcade stages.
- `frontend/src/layouts/nav-config.ts` — role-scoped navigation items.
- `frontend/src/config/routes.ts` — centralized `APP_ROUTES` builders.

## References

See [frontend README](../../../frontend/README.md) and [route-and-guard](../patterns/route-and-guard.md).
