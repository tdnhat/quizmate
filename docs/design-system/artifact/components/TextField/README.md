# TextField

A labelled single-line input, 40px, with optional hint and an error message linked by `aria-describedby`. Source: `shared/ui/input.tsx`, `form.tsx`.

## Use

- The label is always visible above the field; a placeholder never replaces it.
- Errors are text plus an icon under the field, border `danger-default`, `aria-invalid="true"`.
- Required `*` only in forms that really submit (CR-12). Empty selects always show a placeholder such as "Choose curriculum".
- Font size stays 16px on phones so iOS does not zoom.

## Tokens

`border-control`, `surface-default`, `text-muted` (placeholder), `focus-ring`, `danger-default`, `radius-control`.
