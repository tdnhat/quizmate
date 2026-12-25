---
kind: fe-pattern
name: zod-form
applies_to: [auth-public]
exemplar: [frontend/src/features/auth-public/login.page.tsx, frontend/src/shared/ui/form-fields.tsx]
target: "Zod + React Hook Form validation with accessible field errors"
related: [frontend/patterns/api-errors-and-feedback]
owner: frontend
status: as-built
updated: 2026-12-25
---

## When

Building forms with client-side validation and server field error mapping.

## Steps

1. Define a Zod schema with natural Vietnamese error messages and wire `zodResolver`.
2. Render each input inside `FieldWrapper` (`frontend/src/shared/ui/form-fields.tsx`) with `id`, `label`, `required`, and `error`.
3. Forward `aria-invalid` and `aria-describedby` to inputs, and map `ApiError.fieldErrors` via `setError`.
