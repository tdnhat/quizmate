---
kind: fe-pattern
name: zod-form
applies_to: [auth, settings, categories, quiz-studio]
exemplar: [frontend/src/features/auth/schemas/registerFormSchema.ts, frontend/src/features/auth/components/register/RegisterForm.tsx, frontend/src/features/auth/utils/index.ts]
target: "schema in configurations/, FormField wrappers, useApiFormErrors — Frontend V2 plan §12 rule 11"
related: [frontend/patterns/api-errors-and-feedback, frontend/patterns/dialog-and-confirm]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

Any form that submits to the backend.

## Exemplar

The register form: a zod schema, `useForm({ resolver: zodResolver(schema) })`, shadcn `Form`/`FormField` from `components/ui/form.tsx`, and `handleRegisterError`, which maps a 409 `code` (`DuplicateEmail`, `DuplicateUserName`) to a field with `form.setError`.

## Steps

1. Write the schema in `features/<f>/schemas/<name>Schema.ts`; mirror backend rules from the request DTO (`python3 tools/kb.py show <RequestDto>`) and export `z.infer` types.
2. `useForm<Values>({ resolver: zodResolver(schema), defaultValues })`; render each control inside `FormField` with `FormMessage`.
3. Submit through a mutation hook; disable the submit button while pending.
4. On failure, map field errors (`ValidationProblemDetails.errors`, keyed by property name) and known `code`s to fields with `setError`; put anything else on `root` or in a toast.
5. Reset or close only on success.

## Checks

- Every backend 400 for a field shows under that field, not only in a toast.
- Keyboard submit works; the first invalid field receives focus.

## Gotchas

- `CategoryFormDialog` and Quiz Studio use plain `useState`; migrate them to this pattern when touching validation.
- Backend messages may be Vietnamese or English; show them as returned for business errors.
- Do not duplicate password rules: reuse `PASSWORD_REQUIREMENTS`.

## Related

- [API errors and feedback](api-errors-and-feedback.md)
- [Dialog and confirm](dialog-and-confirm.md)
