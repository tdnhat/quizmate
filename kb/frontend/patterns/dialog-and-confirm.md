---
kind: fe-pattern
name: dialog-and-confirm
applies_to: [shared]
exemplar: [frontend/src/shared/ui/dialog.tsx]
target: "modal dialogs, slide-over sheets, and destructive confirmations"
related: [frontend/patterns/admin-table]
owner: frontend
status: as-built
updated: 2026-12-25
---

## When

Collecting quick modal input, opening responsive drawers/bottom sheets, or confirming destructive actions.

## Steps

1. Use `Dialog` + `DialogContent` for standard modal forms and `SheetContent` for slide-over/bottom-sheet drawers.
2. Use `ConfirmDialog` for archive, delete, or revoke actions with explicit `destructive` styling when appropriate.
3. Close the dialog only inside mutation `onSuccess` so validation or network errors remain visible.
