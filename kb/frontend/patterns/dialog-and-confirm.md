---
kind: fe-pattern
name: dialog-and-confirm
applies_to: [all]
exemplar: [frontend/src/features/categories/components/admin/CategoryFormDialog.tsx, frontend/src/features/categories/components/admin/CategoryDeleteDialog.tsx, frontend/src/features/library/components/quiz-card/QuizDeleteDialog.tsx]
target: "shared/ui FormDialog and ConfirmDialog — Frontend V2 plan §5.4, §7.2"
related: [frontend/patterns/zod-form, frontend/patterns/admin-table]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

Editing a record in place, or confirming a destructive or irreversible action.

## Exemplar

`CategoryFormDialog` (controlled `Dialog` for create and edit) and `CategoryDeleteDialog` (confirmation with an optional reassignment target). `QuizDeleteDialog` is the only `AlertDialog` user.

## Steps

1. The parent owns the open state as the target record (`deletingCategory: Category | null`), not a boolean plus a separate id.
2. The dialog takes `open`, `onOpenChange`, the record and an `onConfirm`/`onSubmit` callback; it never calls the API itself.
3. Destructive confirmation: use `AlertDialog` from `components/ui/alert-dialog.tsx`, name the object in the title, state the consequence, and label the button with the verb ("Delete").
4. Disable confirm while the mutation is pending; close only on success.
5. Focus returns to the trigger on close (Radix does this when the dialog is controlled correctly).

## Checks

- Escape and overlay click close the dialog without side effects.
- A failed mutation leaves the dialog open with the error visible.

## Gotchas

- Three confirmation styles exist (`Dialog`, `AlertDialog`, the take-quiz `ConfirmationModal`); new code uses `AlertDialog`.
- A dialog opened from a dropdown menu item needs the menu closed first, or focus is trapped.

## Related

- [Zod form](zod-form.md)
- [Admin table](admin-table.md)
