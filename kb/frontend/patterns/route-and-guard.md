---
kind: fe-pattern
name: route-and-guard
applies_to: [app-shell]
exemplar: [frontend/src/app/router.tsx, frontend/src/shared/auth/require-auth.tsx, frontend/src/shared/auth/require-guest.tsx, frontend/src/shared/auth/require-role.tsx]
target: "layout-route guards and lazy feature routes"
related: [frontend/patterns/page-and-container]
owner: frontend
status: as-built
updated: 2026-12-19
---

## When

Adding a route, or changing who may open one.

## Exemplar

Follow the [app shell access map](../areas/app-shell.md). In `AppLayout`, browse routes are public siblings of the `RequireAuth` branch. Admin curriculum is nested inside both the authenticated and Admin guards. Check loading, redirects and the rendered outlet.

## Steps

1. Add the path or path builder to `frontend/src/config/app-routes.ts` (`APP_ROUTES`).
2. Export the page from the feature's `lazy.ts`.
3. Register it in `frontend/src/app/router.tsx` under the right layout and guard, importing from `@/features/<f>/lazy`.
4. Role-gated pages go inside `RequireRole`; per-record checks (`user.id === quiz.owner.id`) stay in the container and only hide actions.
5. Update [navigation groups](../../../frontend/src/layouts/app-layout/nav-groups.ts) and preserve role checks.
6. Run `python3 tools/kb.py generate` and confirm the route and its gate with `fe-routes`.

## Checks

- Signed out on a `RequireAuth` route: redirect to `/login?returnUrl=<path>`; after sign-in the user lands back (`return-url.utility.ts` accepts relative paths only).
- Wrong role: redirect to `/forbidden`. Unknown path: `NotFoundPage`.

## Gotchas

- Guards are convenience; the backend decides and its 403/404 must still be shown.
- Join and participate allow guests. Host routes require authentication.
- The dev-only `/__ui` gallery is added only when `import.meta.env.DEV` is true.

## Related

- [Page and container](page-and-container.md)
- [App shell area](../areas/app-shell.md)
