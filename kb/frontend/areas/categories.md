---
kind: fe-area
area: categories
routes: ["/categories", "/categories/all", "/categories/:slug"]
backend_areas: [curriculum, quizzes]
exemplar: frontend/src/features/categories/containers/category-detail.container.tsx
target: "features/categories (browse) — Frontend V2 plan §6"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

> **Contract drift (2026-12-11, after merging `v2`):** the backend no longer serves `api/categories*` or `api/quizzes/by-category-slug/*`; the V1 category taxonomy became curriculum → grade → subject → topic (glossary). Every call in this area is unmatched in `kb/frontend/api/usage.json` and fails at runtime until the area is ported to the curriculum API. See Frontend V2 plan §13.2.

Browsing categories as a signed-in user: the overview (featured, popular, recently added), the full list, and a category's detail page with its paged, filtered quizzes. Admin maintenance is the separate [category-management](category-management.md) feature.

## Layout

- Routes: `CategoriesPage`, `AllCategoriesPage`, `CategoryDetailPage` in `frontend/src/features/categories/lazy.ts`.
- Containers: `frontend/src/features/categories/containers/categories-overview.container.tsx`, `all-categories.container.tsx`, `category-detail.container.tsx`.
- Views: `category-card.view.tsx`, `category-grid.view.tsx`, `category-quiz-card.view.tsx` under `frontend/src/features/categories/views/`.
- API: `frontend/src/features/categories/api/categories.api.ts` (`categoriesApi`) calls `Category.GetAllCategories`, `Category.GetFeaturedCategories`, `Category.GetPopularCategories`, `Category.GetRecentlyAddedCategories`, `Category.GetCategoryBySlug`; the detail page's quiz list goes through `quizzesApi` (`Quiz.GetQuizzesByCategorySlug`).
- Filter view model: `frontend/src/features/categories/models/view/category-quizzes-filter.model.ts` maps URL search params to `ListQuizzesRequest`.

## Data and state

- Keys: `frontend/src/features/categories/hooks/categories.keys.ts` (`categoriesKeys.list`, `featured`, `popular`, `recentlyAdded`, `detail(slug)`, `quizzes(slug, filter)`); hooks in `categories.queries.ts`.
- The detail page keeps page, search and sort in the URL (`useSearchParams`); the all-categories page filters client-side with local `useState`.
- Public API (`frontend/src/features/categories/index.ts`): `categoriesApi`, `categoriesKeys`, `CategoryCardView`, `CategoryGridView`, `CategoryResponse`. Discover, quizzes and quiz-studio import it.
- Realtime: none.

## Routes and access

All three routes sit under `RequireAuth` + `AppLayout`. Inactive categories are filtered by the backend.

## Hazards

- `categoriesKeys.quizzes` caches category quiz lists apart from `quizzesKeys`; a quiz mutation that must refresh category pages invalidates `categoriesKeys.all` too.
- Category management mutations invalidate only `categoryManagementKeys.all`; browse lists refresh after `staleTime` (30 s).
- `CategoryResponse` exists here and in category-management; they are separate models for separate contracts, keep them apart.

## V2 target

Done. Browse cards are views shared through `index.ts`; no context holds server data.

## Read next

- [Query hooks pattern](../patterns/query-hooks.md)
- [List states pattern](../patterns/list-states.md)
- [Backend curriculum area](../../areas/curriculum.md)
