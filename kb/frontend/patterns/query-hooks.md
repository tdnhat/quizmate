---
kind: fe-pattern
name: query-hooks
applies_to: [shared]
exemplar: [frontend/src/features/discover/discover.api.ts, frontend/src/app/providers.tsx]
target: "TanStack Query keys, stale times, and cache invalidation"
related: [frontend/patterns/api-module]
owner: frontend
status: as-built
updated: 2026-12-25
---

## When

Fetching or mutating server state with TanStack Query.

## Steps

1. Define `useQuery` and `useMutation` hooks inside each feature's `*.api.ts` module using deterministic array query keys.
2. Guard parameterized queries with `enabled: Boolean(id)`.
3. Invalidate related list/detail keys in `onSuccess` after writes.
