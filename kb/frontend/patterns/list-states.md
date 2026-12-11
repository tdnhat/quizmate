---
kind: fe-pattern
name: list-states
applies_to: [all]
exemplar: [frontend/src/features/quizzes/components/quiz-card/QuizSkeleton.tsx, frontend/src/components/shared/components/NoQuizzesFound.tsx, frontend/src/features/quizzes/components/join/ErrorState.tsx]
target: "shared/ui EmptyState, LoadError, PageLoader — Frontend V2 plan §12 rule 12"
related: [frontend/patterns/query-hooks, frontend/patterns/page-and-container]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

Rendering any list, grid or detail page that loads data.

## Exemplar

`QuizSkeleton` mirrors the card grid while loading; `NoQuizzesFound` is the shared empty state for quiz lists; `join/ErrorState.tsx` shows a message with a recovery action.

## Steps

1. Loading: a skeleton shaped like the content (`components/ui/skeleton.tsx`), not a full-screen spinner, except for whole-page gates.
2. None yet (empty collection, no filters): say what is missing and offer the creating action when the user can take it.
3. No results (filters active): say nothing matches and offer to clear filters.
4. Error: say what failed and offer retry (`refetch`); never render raw `error.message` from axios.
5. Keep the page frame (breadcrumb, header, filters) visible in every state.

## Checks

- Each of the four states can be reached and looks deliberate.
- Screen readers get the state change (text, not only an illustration).

## Gotchas

- Error and loading components are duplicated per sub-feature (`join/`, `participant/`); reuse one rather than adding another. `kb/frontend/overlay.json` records which is current.
- `QuizDetailPage` renders bare `<div>` text for errors; improve it when touching that page.

## Related

- [Query hooks](query-hooks.md)
- [Frontend UI review](../../architecture/frontend-ui-review.md)
