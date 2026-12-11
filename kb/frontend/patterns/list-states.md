---
kind: fe-pattern
name: list-states
applies_to: [all]
exemplar: [frontend/src/shared/ui/empty-state/empty-state.tsx, frontend/src/shared/ui/load-error/load-error.tsx, frontend/src/shared/ui/page-loader/page-loader.tsx, frontend/src/features/category-management/views/category-table.view.tsx]
target: "every list renders loading, none yet, no results and error — Frontend V2 plan §12 rule 12"
related: [frontend/patterns/query-hooks, frontend/patterns/page-and-container]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

Any screen or section that shows server data.

## Exemplar

`CategoryTableView`: skeleton rows while loading, `LoadError` with retry on error, `EmptyState variant="none-yet"` with a create action when there are no records, and `EmptyState variant="no-results"` with "clear filters" when filters narrow the list to nothing.

## Steps

1. Loading: skeletons (`frontend/src/shared/ui/skeleton.tsx`) shaped like the content for lists; `PageLoader` for a whole page or a lazy route.
2. Error: `LoadError mode="page"` for a failed page load, inline `LoadError` for a section; both take `onRetry` (usually `query.refetch`).
3. Empty: decide `none-yet` vs `no-results` with an `isNarrowing` flag from the filter model; only `none-yet` offers the create action.
4. Data: render the list; keep the previous page visible while paging (`placeholderData: keepPreviousData`).
5. All text comes from the feature's `messages.const.ts` or the defaults in `frontend/src/shared/ui/ui-messages.const.ts`.

## Checks

- A failed load never renders as an empty list: the view reads `isError`, not `data ?? []`.
- Tests cover at least the empty and error states by visible text.

## Gotchas

- `isLoading` is true only for the first load; use `isFetching` for a refresh indicator.
- A section that hides itself on error (for example a guest-only container returning `null`) must not hide errors from signed-in users.

## Related

- [Query hooks](query-hooks.md)
- [Page and container](page-and-container.md)
