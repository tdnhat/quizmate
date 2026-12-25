---
kind: fe-pattern
name: admin-table
applies_to: [admin]
exemplar: [frontend/src/features/admin/admin-quizzes.page.tsx, frontend/src/shared/ui/data-table.tsx]
target: "management tables with toolbar, responsive card fallback, and confirm actions"
related: [frontend/patterns/list-states, frontend/patterns/dialog-and-confirm]
owner: frontend
status: as-built
updated: 2026-12-25
---

## When

Listing records for review, moderation, or bulk management across desktop and mobile viewports.

## Steps

1. Use `ListToolbar` for search and filter controls.
2. Render rows with `DataTable` (`frontend/src/shared/ui/data-table.tsx`), supplying `renderMobileCard` for narrow screens.
3. Wrap destructive or irreversible row actions in `ConfirmDialog` (`frontend/src/shared/ui/dialog.tsx`).
4. Show `Skeleton` while loading and `EmptyState` (`no-data` vs `no-results`) when empty.
