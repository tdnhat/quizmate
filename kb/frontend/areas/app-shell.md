---
kind: fe-area
area: app-shell
routes: ["/forbidden", "/404", "*"]
backend_areas: []
exemplar: frontend/src/app/router.tsx
target: "app/ and layouts/"
owner: frontend
status: as-built
updated: 2026-12-20
---

## Owns

Light Cyan uses a notebook grid across screen sizes. Login and registration center a single form. Admin Home uses desktop tabs, a tablet rail and phone bottom navigation. AdminPageHeader links quiz management, results and curriculum back to Admin Home. Result details return to the results list.

Library uses a tablet rail. Library, Settings, Family and Parent Home use compact headers with the shared account menu and mobile bottom navigation.

Student Learning and personal quiz results reuse the Home sidebar, tablet rail and mobile navigation with page-specific headers.

Light Cyan uses the compact catalogue header for subjects, all quizzes and quiz detail. Student Home has a 256 px sidebar, a 72 px tablet rail and mobile bottom navigation. The standalone onboarding form at `/home#setup` takes precedence for eligible students.

The provider stack, the route tree, the four layouts, and the error pages. It composes features and owns no business data.

## Layout

- More contains secondary links. Guests use the compact menu. Arcade checks the development preference or release flag.

- `frontend/src/main.tsx` mounts `App`.
- `frontend/src/app/app.tsx`: `AppErrorBoundary` > `QueryClientProvider` > `RouterProvider`, plus one `AppToaster` for the whole app.
- `frontend/src/app/query-client.ts`: `createQueryClient()` with `staleTime` 30 s, query `retry` 1, mutation `retry` 0, `refetchOnWindowFocus` false, and a global `onError` that calls `notify.error` once unless the query or mutation has its own `onError` or `meta.skipGlobalError` (401 and cancelled requests are skipped).
- `frontend/src/app/router.tsx`: `createBrowserRouter` table. Feature routes usually use `@/features/<f>/lazy`. Some routes import pages directly, including Treasure Island. [Route providers](../../../frontend/src/app/route-providers.tsx) register the 401 handler and mount account updates.
- `frontend/src/app/app-error-boundary.tsx`: route-level boundary; reloads once on a failed chunk import.
- `frontend/src/app/ui-gallery.page.tsx`: the shared UI gallery at `/__ui`, registered only in dev builds.
- Layouts: `frontend/src/layouts/app-layout/` (`AppLayout` with `AppHeader` and `NavigationRail`), `frontend/src/layouts/auth-layout/auth-layout.tsx`, `frontend/src/layouts/play-layout/play-layout.tsx` (full-screen join and participate), `frontend/src/layouts/public-layout/public-layout.tsx` (landing). Each wraps its `Outlet` in `Suspense` with `PageLoader`.
- Error pages: `frontend/src/layouts/pages/forbidden.page.tsx`, `frontend/src/layouts/pages/not-found.page.tsx`.

## Data and state

A token change in another tab resets the session tree, query cache, connection and practice draft. Route errors use AppLoadError with a focused heading and reload action.

None of its own. Layouts read `useSession()` for the header profile and `isAdmin()` for the admin link; `AppLayout` persists desktop sidebar state only in `localStorage` under `quizmate-sidebar-state`. Tablet and mobile state stay in memory. The provider, shell and menu share the public entry point `frontend/src/shared/ui/sidebar/index.ts`.

## Routes and access

Check [router.tsx](../../../frontend/src/app/router.tsx) when adding a link or changing access.

- Public pages include landing under `PublicLayout`, browsing subjects, quizzes and review details under `AppLayout`, and join and participate under `PlayLayout`.
- Login and registration use `RequireGuest` with `AuthLayout`. Complete upgrade has its own `AuthLayout` branch.
- `RequireAuth` protects the private subtree of `AppLayout` (including session reports), host `PlayLayout` and `FocusLayout` for attempts. Admin routes add `RequireRole`. [Arcade](arcade.md) adds Student and Developer mode gates for student routes.
- Error pages cover forbidden, missing and unmatched routes. Development builds add the UI gallery and Arcade prototypes.

## Hazards

- `router.tsx` re-wraps each feature's lazy export in another `lazy()`; keep the `@/features/<f>/lazy` import shape so the ESLint boundary rule still holds.
- New paths go into `frontend/src/config/app-routes.ts` (`APP_ROUTES`) first; some parameterised paths are still literal strings in `router.tsx`.
- `silentCatches` in `kb/frontend/areas.json` counts empty catch bodies after comments are stripped, so the commented `localStorage` and chunk-reload catches here are counted; they are justified, not violations.

## V2 target

Keep route changes aligned with [frontend checks](../../../frontend/README.md).

## Read next

- [Route and guard pattern](../patterns/route-and-guard.md)
- [Page and container pattern](../patterns/page-and-container.md)
- [Account area](account.md)

## Interface language

The landing navbar, auth layout and app header expose LanguageControl. [Language selection](../../../frontend/src/lib/language.ts) reads `quizmate-language` from localStorage. Missing, invalid or inaccessible values default to Vietnamese. Confirming a change reloads the current URL so module-level labels, validators and formatters agree. Warn about unsaved work before reloading. Active play and focus layouts inherit the selection.

Keep English and Vietnamese copy together in feature message constants via `localize` from `@/lib/language`. Keep API values, route parameters, role names and quiz content stable. Translate display labels only.

For compact navigation, keep the full item name accessible and use short display labels from nav-groups.ts. Mobile notifications reserve space above the bottom bar. Login maps unauthorized responses to the selected language.

LanguageControl uses the shared Select trigger, options and selection indicator. The GB and VN flags under frontend/public/flags are decorative. Keep the language code on the trigger and native language names in the options.

The header, rail, mobile destinations and Home use activePersona from shared/auth/permissions. Ignore an unassigned default and fall back to Teacher, Parent, Student, then Admin among held roles. The rail keeps secondary permissions. Home section links include the hash in active matching. Parent mobile shortcuts lead to family, progress and skills.

Header search uses arrow keys to focus authorized destinations. Enter opens an exact page or the join screen for a six-character alphanumeric code containing digits. A six-letter word keeps an explicit room link alongside quiz and subject search. Keep localized labels in subject-display-name.utility.ts aligned with SubjectSearch.Resolve for backend quiz and subject filters.

- Teaching permissions expose /submissions and /library/host across personas. Changing the default persona clears non-session queries before refreshing the session.
