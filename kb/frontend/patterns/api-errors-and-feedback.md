---
kind: fe-pattern
name: api-errors-and-feedback
applies_to: [all]
exemplar: [frontend/src/features/quizzes/services/quizPublisher.ts, frontend/src/features/quizzes/api/sessionApi.ts, frontend/src/features/auth/utils/index.ts]
target: "shared/api/api-error.ts (ApiError) and shared/notify — Frontend V2 plan §5.2"
related: [frontend/patterns/zod-form, frontend/patterns/query-hooks]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

Showing the outcome of a request: success toast, business error, validation error, or unexpected failure.

## Exemplar

`quizPublisher.ts` reads `ProblemDetails.detail ?? title` and the structured `errors[]` into `QuizPublishFailure`, and `describePublishFailure` turns it into one toast line. `sessionApi.ts` (`toLiveSessionError`) maps status codes to messages with a local fallback. `getAccountConflict` maps a 409 `code` to a form field.

## Steps

1. Read the error as `AxiosError<{ title?: string; detail?: string; errors?: unknown; code?: string }>`.
2. Business errors (400/409/404 with a `detail`): show the backend message. Validation (400 with `errors` dictionary): map to fields. 401 is handled globally; 403 means "not allowed", 429 "try again later".
3. Otherwise show a local fallback naming the action ("Failed to save category.").
4. Success: one toast naming the object (`"<Title>" deleted successfully`). No toast for reads.
5. Show a toast once per failure: in the mutation's `onError` or the caller, not both.

## Checks

- Each failing path shows exactly one message, in the language of the surrounding screen.
- `traceId` from the response is logged with `console.error` for unexpected failures.

## Gotchas

- `useAuthMutations` replaces real errors with "Invalid credentials"; do not copy that.
- Toasts on the landing page are lost (no `<Toaster>` there).
- Wording is mixed English/Vietnamese today; match the screen, and use the glossary for nouns.

## Related

- [Backend errors and status codes](../../patterns/errors-and-status-codes.md)
- [Zod form](zod-form.md)
