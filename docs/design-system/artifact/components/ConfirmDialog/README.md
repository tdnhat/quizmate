# ConfirmDialog

A short modal that confirms one consequential action; the confirm button names the action. Source: `shared/ui/confirm-dialog`, `alert-dialog.tsx`, `dialog.tsx`.

## Use

- Dialog for ≤5 fields; Sheet for builders, filters and the question map; a page for long tasks (CR-04).
- Destructive variant uses the danger button: "Delete classroom", never "OK".
- Focus is trapped, Esc closes (except while submitting) and focus returns to the trigger.
