---
kind: fe-pattern
name: zod-form
applies_to: [account, curriculum-management, quiz-studio, reviews]
exemplar: [frontend/src/features/curriculum-management/configurations/subject-form.schema.ts, frontend/src/features/curriculum-management/containers/subject-form.container.tsx, frontend/src/shared/forms/form-field.tsx, frontend/src/shared/forms/use-api-form-errors.ts]
target: "RHF + zod schema in configurations/, FormField wrappers, applyApiFormErrors — Frontend V2 plan §12 rules 11 and 18"
related: [frontend/patterns/api-errors-and-feedback, frontend/patterns/dialog-and-confirm]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

Any form that sends data to the backend.

## Exemplar

Subject form: the zod schema lives in `configurations/subject-form.schema.ts` with messages from `messages.const.ts`; `subject-form.mapper.ts` converts between response, form values and request; the container uses `useForm({ resolver: zodResolver(schema) })`, maps a 409 to the name field and other server field errors with `applyApiFormErrors`, and falls back to `notify.error`.

## Steps

1. Schema in `configurations/<name>.schema.ts`; export the inferred `FormValues` type.
2. A mapper in `mappers/` when form values differ from the request or response shape.
3. Render each control inside `FormField` (`frontend/src/shared/forms/form-field.tsx`): label, required marker, description, error with `aria-describedby`.
4. Disable submit while the form is invalid or the mutation is pending.
5. On failure call `applyApiFormErrors(error, { setError, knownFields, codeFieldMap })`; if it returns `false`, `notify.error(error)`.
6. Never check uniqueness on the client; submit and map the 409.

## Checks

- Errors show after touch or submit, not while typing the first time.
- A field error from the backend lands on the matching field (keys compared case-insensitively); unmatched messages show as one toast.

## Gotchas

- **One validator per rule set** (plan §12 rule 18): when the client repeats a backend rule (publish readiness), it lives in one pure function such as quiz-studio's `validateForPublish`, and the client list and the backend's `errors[]` render the same way. Do not scatter the same check across schema, container and view.
- `frontend/src/shared/ui/form.tsx` (the old `Form*` kit) has no importer; use `FormField` from `shared/forms`.
- Reviews still report server errors only as a toast.

## Related

- [Dialog and confirm](dialog-and-confirm.md)
- [API errors and feedback](api-errors-and-feedback.md)
