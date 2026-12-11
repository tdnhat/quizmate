---
kind: fe-pattern
name: api-module
applies_to: [all]
exemplar: [frontend/src/features/curriculum-management/api/curriculum-management.api.ts, frontend/src/config/api-endpoints.ts]
target: "features/<f>/api/<f>.api.ts over shared/api/http-client.ts — Frontend V2 plan §12 rules 3–4"
related: [frontend/patterns/query-hooks, frontend/patterns/api-errors-and-feedback]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

A feature calls a backend operation.

## Exemplar

`curriculumManagementApi` in `curriculum-management.api.ts`: one object of async functions, each building the URL from `SUBJECT_ENDPOINTS` or `TOPIC_ENDPOINTS`, the query string with `buildQueryString` and paging with `normalizePagingParams`, calling `httpClient.<verb><T>()` and returning `response.data` typed with a response model.

## Steps

1. Read the contract: `python3 tools/kb.py show <operationId>` and the DTOs in `kb/api/dtos.json`.
2. Add the path to the matching dictionary in `frontend/src/config/api-endpoints.ts`; endpoints live nowhere else.
3. Write `models/request/*.request.ts` and `models/response/*.response.ts` to match the DTOs; backend enums come from `frontend/src/shared/types/enums.ts`.
4. Add a function to `api/<f>.api.ts` that calls `httpClient` and returns the response model. No UI, no toasts, no query client.
5. Guest or anonymous calls pass `{ authMode: 'guest', guestSessionId }` or `{ authMode: 'none' }`; never set `Authorization` by hand.
6. Export the API object from `index.ts` only if another feature needs it.
7. Run `python3 tools/kb.py generate`; `fe-api <text>` must show the new call joined to its operationId.

## Checks

- `fe-api` reports `unmatched: 0` and `dynamic: 0` in `kb/frontend/api/usage.json`.
- Long-running calls set their own `timeout` (the AI draft call does); the default is 15 s.

## Gotchas

- A URL built outside `api-endpoints.ts` still works but hides the call from reviewers; keep it in the dictionary.
- Before changing a backend contract, `python3 tools/kb.py show <operationId>` lists every frontend caller.

## Related

- [Query hooks](query-hooks.md)
- [API errors and feedback](api-errors-and-feedback.md)
