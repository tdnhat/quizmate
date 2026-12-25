---
kind: fe-pattern
name: api-module
applies_to: [shared]
exemplar: [frontend/src/shared/api/http-client.ts, frontend/src/features/studio/studio.api.ts]
target: "feature API and TanStack Query hook modules"
related: [frontend/patterns/query-hooks, frontend/patterns/api-errors-and-feedback]
owner: frontend
status: as-built
updated: 2026-12-25
---

## When

Calling backend REST endpoints from a feature module.

## Steps

1. Place typed DTOs and TanStack Query hooks inside `frontend/src/features/<feature>/<feature>.api.ts`.
2. Call the shared `httpClient` (`frontend/src/shared/api/http-client.ts`) with relative paths under `/api`.
3. Invalidate affected query keys inside mutation `onSuccess` handlers.
