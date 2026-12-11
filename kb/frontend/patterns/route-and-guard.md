---
kind: fe-pattern
name: route-and-guard
applies_to: [app-shell]
exemplar: [frontend/src/app/router.tsx, frontend/src/shared/auth/require-auth.tsx, frontend/src/shared/auth/require-guest.tsx, frontend/src/shared/auth/require-role.tsx]
target: "layout-route guards and lazy feature routes — Frontend V2 plan §5.3, Appendix A.6, A.10"
related: [frontend/patterns/page-and-container]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

Adding a route, or changing who may open one.

## Exemplar

`router.tsx` nests element-only layout routes: `RequireGuest` > `AuthLayout` for login and register; `RequireAuth` > `AppLayout` for signed-in pages; `RequireRole role="Admin"` inside that for `/admin/curriculum`; `PublicLayout` and `PlayLayout` without a guard. Each guard shows `PageLoader` while the session loads, then renders `Outlet` or redirects.

## Steps

1. Add the path or path builder to `frontend/src/config/app-routes.ts` (`APP_ROUTES`).
2. Export the page from the feature's `lazy.ts`.
3. Register it in `frontend/src/app/router.tsx` under the right layout and guard, importing from `@/features/<f>/lazy`.
4. Role-gated pages go inside `RequireRole`; per-record checks (`user.id === quiz.owner.id`) stay in the container and only hide actions.
5. Navigation entries go in `frontend/src/layouts/app-layout/navigation-rail.tsx` (admin links behind `isAdmin`).
6. Run `python3 tools/kb.py generate` and confirm the route and its gate with `fe-routes`.

## Checks

- Signed out on a `RequireAuth` route: redirect to `/login?returnUrl=<path>`; after sign-in the user lands back (`return-url.utility.ts` accepts relative paths only).
- Wrong role: redirect to `/forbidden`. Unknown path: `NotFoundPage`.

## Gotchas

- Guards are convenience; the backend decides and its 403/404 must still be shown.
- Play routes are public on purpose so guests can join; do not wrap them in `RequireAuth`.
- The dev-only `/__ui` gallery is added only when `import.meta.env.DEV` is true.

## Related

- [Page and container](page-and-container.md)
- [App shell area](../areas/app-shell.md)
