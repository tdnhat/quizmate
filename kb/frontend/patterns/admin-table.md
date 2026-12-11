---
kind: fe-pattern
name: admin-table
applies_to: [curriculum-management]
exemplar: [frontend/src/features/curriculum-management/containers/curriculum-management.container.tsx, frontend/src/features/curriculum-management/views/subject-table.view.tsx, frontend/src/features/curriculum-management/models/view/subject-filter.model.ts]
target: "shared/ui DataTable, SearchBox, Pagination, RowActions — Frontend V2 plan §11, Appendix A.4"
related: [frontend/patterns/dialog-and-confirm, frontend/patterns/query-hooks, frontend/patterns/list-states]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

A paged, searchable, filterable list of records with row actions, usually behind `RequireRole`.

## Exemplar

`CurriculumManagementContainer`: filters in the URL, one list query keyed by the filter, `SubjectTableView` over `DataTable`, row actions through `RowActions`, a form dialog container and a delete `ConfirmDialog`, all wired through a reducer for dialog target and busy rows.

## Steps

1. Backend: a `PagingRequest`-based list returning `PagingResult<T>`; see the backend [pagination pattern](../../patterns/pagination.md). Add the URL to `frontend/src/config/api-endpoints.ts`.
2. View model in `models/view/<f>-filter.model.ts`: parse search params into a filter, write a filter back to params, and `is<F>FilterNarrowing()` for the empty state.
3. Key factory: `list(filter)` under `lists()` under `all`, so toggles can patch every page and mutations can invalidate `all`.
4. Columns in `configurations/<f>-table-columns.const.tsx`; the table view takes rows, loading/error flags and callbacks, and renders `EmptyState` (`none-yet` vs `no-results`) and `LoadError` with retry.
5. Row actions in a `<f>-row-actions.view.tsx` over `RowActions`; every icon action has an `aria-label` from `messages.const.ts`.
6. `SearchBox` (debounced) and `Pagination` from `frontend/src/shared/ui/`; changing any filter resets `page` to 1.
7. Dialog target and busy ids in a reducer with `createInitialState()`.

## Checks

- Search is trimmed and sent as `undefined` when empty.
- After create, edit, toggle or delete, the list refreshes; other features' lists are invalidated through their exported keys when they show the same records.
- `curriculum-management.container.test.tsx` shows how to test filters, empty states and the delete flow by role and name.

## Gotchas

- Route guards hide the page; the backend still decides. Show its 403 instead of hiding it.
- Optimistic updates only for toggles; roll back on error.

## Related

- [Dialog and confirm](dialog-and-confirm.md)
- [Curriculum management area](../areas/curriculum-management.md)
