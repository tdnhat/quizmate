---
kind: fe-pattern
name: list-states
applies_to: [shared]
exemplar: [frontend/src/shared/ui/system-states.tsx]
target: "loading, empty, no-results, and retryable error states"
related: [frontend/patterns/admin-table]
owner: frontend
status: as-built
updated: 2026-12-25
---

## When

Rendering any list, grid, or table backed by an async query.

## Steps

1. Render `Skeleton` or `ShellSkeleton` while `isLoading` is true.
2. Render `LoadError` with an `onRetry` callback when `isError` is true.
3. Render `EmptyState` with `variant="no-data"` for an empty collection or `variant="no-results"` when filters/search match nothing.
