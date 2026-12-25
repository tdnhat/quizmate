---
kind: fe-pattern
name: page-and-container
applies_to: [app-shell]
exemplar: [frontend/src/features/discover/quizzes.page.tsx, frontend/src/features/studio/studio-editor.page.tsx]
target: "feature page modules and reusable feature components"
related: [frontend/patterns/route-and-guard]
owner: frontend
status: as-built
updated: 2026-12-25
---

## When

Adding a new screen under `frontend/src/features/<feature>/`.

## Steps

1. Name route screens `<screen>.page.tsx` with a default export so `frontend/src/app/router.tsx` can `lazy()`-load them cleanly.
2. Extract reusable feature sub-views into `frontend/src/features/<feature>/components/`.
3. Keep `PageHeader`, spacing, and Light Cyan surface tokens consistent with `frontend/src/app/ui-gallery.page.tsx`.
