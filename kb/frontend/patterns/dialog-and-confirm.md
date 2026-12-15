---
kind: fe-pattern
name: dialog-and-confirm
applies_to: [curriculum-management, library, reviews, quiz-studio, quizzes]
exemplar: [frontend/src/features/curriculum-management/containers/subject-form.container.tsx, frontend/src/shared/ui/form-dialog/form-dialog.tsx, frontend/src/shared/ui/confirm-dialog/confirm-dialog.tsx]
target: "shared/ui FormDialog and ConfirmDialog — Frontend V2 plan Appendix A.1, A.5"
related: [frontend/patterns/zod-form, frontend/patterns/admin-table]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

A form in a dialog (create, edit), or a confirmation before a destructive or irreversible action.

## Exemplar

- `SubjectFormContainer`: owns the form and the save mutation, renders `FormDialog` with `isSubmitting`, `submitDisabled` and `isDirty`, and closes the dialog itself only after success.
- The subject delete in `curriculum-management.container.tsx`: `ConfirmDialog` with `tone="danger"` and an async `onConfirm` so the dialog stays open with a spinner until the request settles.

## Steps

1. The page container keeps the dialog target in state (`{ kind: 'edit', subject }` in a reducer) and renders one dialog container.
2. Form dialogs: `FormDialog` + react-hook-form + zod (see [zod form](zod-form.md)). Pass `isDirty` so closing asks before discarding.
   For a long form with a short heading, pass `scrollBody` to keep the header and actions visible. Let the body own vertical scrolling, as in the question bank editor.
3. Confirmations: `ConfirmDialog` with `title`, `message` and `confirmText` from `messages.const.ts`; `tone="danger"` for destructive actions; end the message with a sentence saying it cannot be undone.
4. Return the mutation promise from `onConfirm`; on rejection the dialog stays open and the error is reported (`notify.error` or the global handler).
5. Use `typedConfirmation` or `replacement` instead of building a custom dialog.

## Checks

- While submitting, Escape, outside click and Cancel do nothing.
- Focus returns to the trigger on close; tests find dialogs by role and name.

## Gotchas

- `frontend/src/shared/ui/alert-dialog.tsx` and `dialog.tsx` are Radix primitives behind the composites; features use `ConfirmDialog` and `FormDialog`, not the primitives.
- Do not close the dialog in the view; the container closes it on success.

## Related

- [Zod form](zod-form.md)
- [Admin table](admin-table.md)
