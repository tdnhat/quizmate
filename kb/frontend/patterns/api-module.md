---
kind: fe-pattern
name: api-module
applies_to: [all]
exemplar: [frontend/src/api/category.ts, frontend/src/features/settings/api/settingsApi.ts]
target: "features/<f>/api/<f>.api.ts over shared/api/http-client.ts, routes in config/api-endpoints.ts — Frontend V2 plan §5.2"
related: [frontend/patterns/query-hooks, frontend/patterns/api-errors-and-feedback]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

Calling a backend operation that no API function wraps yet, or changing one after a backend contract change.

## Exemplar

`frontend/src/api/category.ts`: one exported async function per operation, typed with the response model, returning `response.data`. `settingsApi.ts` shows the object form and a `multipart/form-data` upload.

## Steps

1. Find the operation: `python3 tools/kb.py search <words> --kind ops`, then `show <operationId>` for verb, route, auth, request DTO and current frontend callers.
2. Read the DTOs with `python3 tools/kb.py show <DtoName>`; write the request and response types to match field names and nullability exactly (enums are strings).
3. Add the function to the area's module: `features/<f>/api/` when the feature has one, else the matching `frontend/src/api/<resource>.ts`. Path is relative to `/api` (`/quizzes/${id}`), never absolute.
4. Pass query filters as `{ params }`, files as `FormData`, and the realtime connection as `hub.requestHeaders()` when the result is pushed back.
5. Return `response.data`; let errors propagate to the caller (see `api-errors-and-feedback`).
6. Run `python3 tools/kb.py generate` and confirm `fe-api <route words>` shows the call matched to the operation.

## Checks

- `python3 tools/kb.py fe-api --uncalled` no longer lists the operation.
- No `api.` call outside an API module; `fe-api` shows the file.

## Gotchas

- Create returns `201` with an id, update returns the id, delete returns `204`: do not type them as entities.
- Never call `api` from a component (`AIQuizDialog.tsx` does; do not copy it).
- Long operations need their own `timeout`; the instance default is 10 s.

## Related

- [Query hooks](query-hooks.md)
- [API endpoint conventions](../../architecture/api-endpoints.md)
