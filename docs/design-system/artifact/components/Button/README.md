# Button

The one control for actions: primary, secondary, ghost and danger, at 32, 40 and 48px. Source: `frontend/src/shared/ui/button.tsx`.

## Use

- **One primary per region** (F2, CR-02). The header's third and later actions go into an overflow menu.
- Labels are verbs in sentence case: "Start quiz", "Save changes" — never "OK" or "Submit Form".
- **Danger** appears only inside a `ConfirmDialog`. Outside one, destructive actions are a ghost item in the overflow menu.
- 48px (`lg`) for primary actions on phones and in sticky action bars; 40px elsewhere.
- Disabled is opacity .5 plus `aria-disabled`; keep it focusable when a tooltip explains why.
- Loading replaces the leading icon with a spinner, keeps the width and sets `aria-busy`.

## Tokens

`brand-default`, `brand-strong` (hover), `text-on-brand`, `border-control`, `surface-muted`, `danger-default`, `radius-control`, `focus-ring`.
