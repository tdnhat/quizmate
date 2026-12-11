---
kind: fe-pattern
name: admin-table
applies_to: [categories]
exemplar: [frontend/src/pages/admin/CategoryManagementPage.tsx, frontend/src/features/categories/components/admin/CategoryAdminTable.tsx, frontend/src/components/shared/components/Pagination.tsx]
target: "features/category-management with shared/ui DataTable, SearchBox, RowActions — Frontend V2 plan §11"
related: [frontend/patterns/dialog-and-confirm, frontend/patterns/query-hooks, frontend/patterns/list-states]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

A paged, searchable, filterable list of records with row actions, usually admin-only.

## Exemplar

`CategoryManagementPage`: page, search and active filter in state; `GET categories/management` with `PagingRequest` fields; table, form dialog and delete dialog as children; one invalidation helper for every mutation.

## Steps

1. Backend: a `PagingRequest`-based list returning `PagingResult<T>` (`items`, `totalCount`, `page`, `pageSize`); see the backend [pagination pattern](../../patterns/pagination.md).
2. Query key includes every filter: `["manage-<resource>", page, search, filter]`; reset `page` to 1 when a filter changes.
3. The table component receives rows and callbacks (`onEdit`, `onDelete`, `onToggle…`); it renders no dialogs and calls no API.
4. Row actions open dialogs by setting the target record; toggles call a mutation directly.
5. Render loading, empty ("no records yet"), no-results ("nothing matches") and error states.
6. Use `Pagination` from `components/shared/components/Pagination.tsx`.

## Checks

- Search is trimmed and sent as `undefined` when empty.
- After create, edit, toggle or delete, both the management list and public lists refresh.

## Gotchas

- Role checks in the page are cosmetic; keep the page usable when the backend answers 403.
- The search input triggers a request per keystroke; debounce with `components/shared/hooks/useDebounce.ts`.

## Related

- [Dialog and confirm](dialog-and-confirm.md)
- [Categories area](../areas/categories.md)
