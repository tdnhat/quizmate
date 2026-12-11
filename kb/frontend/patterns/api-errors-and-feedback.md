---
kind: fe-pattern
name: api-errors-and-feedback
applies_to: [all]
exemplar: [frontend/src/shared/api/http-client.ts, frontend/src/shared/api/problem-details.ts, frontend/src/shared/notify/notify.ts, frontend/src/app/query-client.ts]
target: "one ApiError, one notify API, no silent failures — Frontend V2 plan Appendix A.3, A.8 rule 6"
related: [frontend/patterns/zod-form, frontend/patterns/query-hooks]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

Any request can fail, and any action needs feedback.

## Exemplar

`httpClient` rejects with `ApiError` only: `parseAxiosErrorToApiError` in `problem-details.ts` reads ProblemDetails (`detail`, `code`, `errors` as field errors or publish errors), `Retry-After` for 429, and marks network failures and cancellations. `ApiError.message` is already the user-facing text (Appendix A.3). `notify.error(error)` shows it; `createQueryClient()` calls it once for any query or mutation without its own `onError`.

## Steps

1. Let the global handler report query and mutation failures. Add an `onError` (or `meta: { skipGlobalError: true }`) only when the screen shows the error itself.
2. Forms: map field errors and known 409 `code`s with `applyApiFormErrors` (see [zod form](zod-form.md)); fall back to `notify.error`.
3. Success: `notify.success(<F>_MESSAGES.<action>Succeeded)` from the container or mutation `onSuccess`.
4. Page loads: render `LoadError mode="page"` with retry; a 404 load shows not found, not a toast.
5. Requests outside Query (realtime subscribe, best-effort cleanup, polling) **must** rethrow, call `notify.error`, set a visible state (for example "not live"), or carry a one-line comment saying why ignoring is safe.

## Checks

- `grep -rn "catch(() => {})" frontend/src` returns nothing (plan §13 Phase 11 acceptance).
- The `silentCatches` metric per area in `kb/frontend/areas.json` stays 0. It counts empty catch handlers (`.catch(() => {})`, `catch {}`) that have no `//` comment on their line or the two lines above.
- 401 is never shown: the handler registered in `frontend/src/app/router.tsx` clears the session and redirects to `/login?returnUrl=`.

## Gotchas

- Never branch on `detail` text; branch on `status` and `code`.
- 5xx `detail` is dropped on purpose; users see the generic message.
- Do not import `react-hot-toast` or `axios` in features; ESLint rejects it.

## Related

- [Query hooks](query-hooks.md)
- [Backend errors and status codes](../../patterns/errors-and-status-codes.md)
