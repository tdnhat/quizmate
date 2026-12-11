---
kind: fe-area
area: category-management
routes: ["/admin/categories"]
backend_areas: [curriculum]
exemplar: frontend/src/features/category-management/containers/category-management.container.tsx
target: "features/category-management, the V2 reference feature — Frontend V2 plan §11"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

> **Contract drift (2026-12-11, after merging `v2`):** the backend no longer serves `api/categories*` or `api/quizzes/by-category-slug/*`; the V1 category taxonomy became curriculum → grade → subject → topic (glossary). Every call in this area is unmatched in `kb/frontend/api/usage.json` and fails at runtime until the area is ported to the curriculum API. See Frontend V2 plan §13.2.

Admin maintenance of categories: the paged, searchable, filterable table; create and edit in a form dialog; toggle featured and active; reorder; delete with reassignment of the category's quizzes. It is the **reference feature**: copy its shape for any new feature (`frontend/AGENTS.md`, `skills/quizmate-frontend-feature/SKILL.md`).

## Layout

- Route: `CategoryManagementPage` in `frontend/src/features/category-management/lazy.ts`.
- Containers: `frontend/src/features/category-management/containers/category-management.container.tsx` (page: filters, table, delete confirm) and `category-form.container.tsx` (create/edit dialog).
- Views: `category-table.view.tsx` (`DataTable` + `EmptyState` + `LoadError`), `category-row-actions.view.tsx` (`RowActions`), `category-filter-popover.view.tsx`, `category-form.view.tsx` under `frontend/src/features/category-management/views/`.
- Configurations: `category-form.schema.ts` (zod), `category-table-columns.const.tsx`, `messages.const.ts`.
- Models: `models/request/`, `models/response/`, and `frontend/src/features/category-management/models/view/category-filter.model.ts` (URL ⇄ filter, `isCategoryFilterNarrowing`); `frontend/src/features/category-management/mappers/category-form.mapper.ts` (response ⇄ form values).
- API: `frontend/src/features/category-management/api/category-management.api.ts` calls `Category.GetManageCategories`, `Category.GetAllCategories`, `Category.CreateCategory`, `Category.UpdateCategory`, `Category.ToggleFeatured`, `Category.ToggleActive`, `Category.ReorderCategories`, `Category.DeleteCategory`.

## Data and state

- Keys: `frontend/src/features/category-management/hooks/category-management.keys.ts` (`all`, `lists()`, `list(filter)`, `active()`). Every mutation in `category-management.queries.ts` invalidates `categoryManagementKeys.all`.
- The two toggles are the only optimistic updates: they patch every cached list page and roll back on error.
- Filters (search, active, featured, page) live in the URL; dialog target and busy row ids live in the reducer in `frontend/src/features/category-management/hooks/use-category-management-state.ts` (`createInitialState()`).
- Realtime: none.

## Routes and access

`/admin/categories` sits under `RequireAuth` > `RequireRole role="Admin"`; others go to `/forbidden`. The backend enforces the Admin role; its refusals are still shown.

## Hazards

- Delete uses `ConfirmDialog` with a `replacement` select; the chosen id goes out as `?reassignToCategoryId=`. Read the backend rule (`python3 tools/kb.py show Category.DeleteCategory`) before changing what happens to the category's quizzes.
- A 409 on save is mapped to the name field directly in `category-form.container.tsx`, before `applyApiFormErrors` handles 400 field errors.
- `frontend/src/features/category-management/index.ts` has no importer yet (`unreferencedFiles`); it is the public API for later consumers, not dead code.
- Browse lists in `categories` are not invalidated by these mutations.

## V2 target

Done; meets plan §11.4. Tests: `category-management.container.test.tsx`, `category-form.container.test.tsx`.

## Read next

- [Admin table pattern](../patterns/admin-table.md)
- [Dialog and confirm pattern](../patterns/dialog-and-confirm.md)
- [Zod form pattern](../patterns/zod-form.md)
