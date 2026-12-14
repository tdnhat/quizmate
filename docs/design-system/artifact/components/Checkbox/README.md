# Checkbox, Radio and Switch

Binary and single-choice controls whose whole label is the hit area. Source: `shared/ui/checkbox.tsx`, `radio.tsx`, `switch.tsx`.

## Use

- Checkbox for independent options, Radio for one of a short list (≤5; otherwise a select), Switch only for settings that apply immediately.
- Borders use `border-control` so the unchecked state passes 3:1 in both themes.
- Checked fills with `brand-default`; the check mark uses `text-on-brand`.
- In a quiz, answers are `AnswerOption`, never bare checkboxes.
