---
kind: fe-area
area: categories
routes: ["/categories", "/categories/all", "/categories/:slug", "/admin/categories"]
backend_areas: [categories, quizzes]
exemplar: frontend/src/pages/admin/CategoryManagementPage.tsx
target: "features/categories (browse) and features/category-management (admin, the V2 reference feature) — Frontend V2 plan §11"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

Category browsing (list, all, detail with quiz filters) and admin category management (create, edit, toggle featured/active, reorder, delete with reassignment).

## Layout

- API: `frontend/src/api/category.ts`; types: `frontend/src/types/category.ts`.
- Browse: `frontend/src/pages/home/categories/`, `features/categories/components/` (`CategoryCard`, `CategoryGrid`, `category-card/CategoryCarousel.tsx`, `category-detail/*`).
- Detail filters: `features/categories/contexts/CategoryDetailContext.tsx` with `frontend/src/features/filters/hooks/useFilter.ts`.
- Admin: `frontend/src/pages/admin/CategoryManagementPage.tsx` with `features/categories/components/admin/CategoryAdminTable.tsx`, `CategoryFormDialog.tsx`, `CategoryDeleteDialog.tsx`.

## Data and state

`CategoriesContext` (app root) holds `["categories"]` and featured categories. The admin page queries `["manage-categories", page, search, activeFilter]` and invalidates it with `["categories"]` after every mutation.

## Routes and access

All signed-in. `/admin/categories` redirects non-admins to `/home` inside the page (`user.role`); the backend enforces `[Authorize(Roles = Admin)]`.

## Hazards

- `useFilter` throws unless a `CategoryDetailProvider` or `QuizzesProvider` is above it.
- `CategoryFormDialog` uses plain `useState`, not react-hook-form; validation messages are local.
- Delete with quizzes needs `reassignToCategoryId` or the backend deletes the quizzes.
- `category-detail/ViewMode.tsx` is unused.

## V2 target

Admin management is rewritten first as the reference feature (data table, form dialog, confirm dialog, key factory); browse is refactored onto shared cards.

## Read next

- [Admin table pattern](../patterns/admin-table.md)
- [Dialog and confirm pattern](../patterns/dialog-and-confirm.md)
- [Backend categories area](../../areas/categories.md)
