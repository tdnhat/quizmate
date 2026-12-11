---
kind: fe-area
area: discover
routes: ["/home"]
backend_areas: [curriculum, quizzes]
exemplar: frontend/src/features/discover/containers/discover.container.tsx
target: "features/discover, a thin page over shared cards — Frontend V2 plan §6"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

> **Contract drift (2026-12-11, after merging `v2`):** the backend no longer serves `api/categories*` or `api/quizzes/by-category-slug/*`; the V1 category taxonomy became curriculum → grade → subject → topic (glossary). Every call in this area is unmatched in `kb/frontend/api/usage.json` and fails at runtime until the area is ported to the curriculum API. See Frontend V2 plan §13.2.

The signed-in home page: up to six featured categories (falling back to the first six of all categories) and six popular public quizzes.

## Layout

- Route: `HomePage` in `frontend/src/features/discover/lazy.ts`.
- Container: `frontend/src/features/discover/containers/discover.container.tsx`.
- Views: `frontend/src/features/discover/views/discover-quizzes.view.tsx` (renders `QuizCardView` from `@/features/quizzes`), `discover-section-header.view.tsx`; categories render with `CategoryGridView` from `@/features/categories`.
- Copy: `frontend/src/features/discover/configurations/messages.const.ts`.
- No API module: `frontend/src/features/discover/hooks/discover.queries.ts` calls `categoriesApi` (`Category.GetFeaturedCategories`, `Category.GetAllCategories`) and `quizzesApi` (`Quiz.GetAllQuizzes`) through their feature barrels.

## Data and state

- Keys: `frontend/src/features/discover/hooks/discover.keys.ts` (`discoverKeys.categories()`, `recommendedQuizzes()`).
- Both queries are read-only; there are no mutations and no realtime.

## Routes and access

`/home` sits under `RequireAuth` + `AppLayout` and is the default target after sign-in.

## Hazards

- "Recommended" is the public quiz list sorted by completions; nothing personalises it. Do not claim personalisation in copy or code.
- The same data is cached under `discoverKeys` and under `quizzesKeys`/`categoriesKeys`; invalidating those does not refresh the home page until `staleTime` passes.
- `frontend/src/features/discover/index.ts` has no importer (`unreferencedFiles`); it only exports `discoverKeys`.
- Changing `QuizCardView` or `CategoryGridView` changes browse pages too.

## V2 target

Done. Stays a thin page composed from other features' public views.

## Read next

- [Quizzes area](quizzes.md)
- [Categories area](categories.md)
- [Page and container pattern](../patterns/page-and-container.md)
