# InlineAlert

A message inside the page: info, attention or danger, with an icon and words. Source: `shared/ui/alert.tsx`, `load-error`, `feedback-panel.tsx`.

## Use

- Never a toast and an inline error for the same event (CR-05).
- Load errors distinguish not found (no Retry), network (Retry) and forbidden (link home).
- A validation summary takes focus after a failed submit and links to each field.
