---
kind: fe-pattern
name: api-errors-and-feedback
applies_to: [shared]
exemplar: [frontend/src/shared/api/api-error.ts, frontend/src/shared/api/problem-details.ts]
target: "error normalization and user-facing Vietnamese feedback"
related: [frontend/patterns/api-module, frontend/patterns/zod-form]
owner: frontend
status: as-built
updated: 2026-12-25
---

## When

Handling failed HTTP requests, inline field errors, or toast notifications.

## Steps

1. Let `frontend/src/shared/api/http-client.ts` normalize API responses into `ApiError` via `problem-details.ts`.
2. Show concise Vietnamese feedback via `Alert` or `react-hot-toast`; never expose raw status codes, internal enums, or endpoint paths.
3. Map `err.fieldErrors` onto form fields with React Hook Form `setError`.
