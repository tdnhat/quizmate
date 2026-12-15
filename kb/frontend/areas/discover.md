---
kind: fe-area
area: discover
routes: ["/home"]
backend_areas: [curriculum, quizzes]
exemplar: frontend/src/features/discover/containers/discover.container.tsx
target: "features/discover, a thin page over shared cards — Frontend V2 plan §6"
owner: frontend
status: as-built
updated: 2026-12-15
---

## Owns

The signed-in home page: up to six subjects from the first nonempty group (grade, featured, active) and six popular public quizzes.

## Layout

- Route: `HomePage` in `frontend/src/features/discover/lazy.ts`.
- Container: `frontend/src/features/discover/containers/discover.container.tsx`.
- Views: `frontend/src/features/discover/views/discover-quizzes.view.tsx` (renders `QuizCardView` from `@/features/quizzes`), `discover-section-header.view.tsx`; subjects render with `SubjectGridView` from `@/features/curriculum`.
- Copy: `frontend/src/features/discover/configurations/messages.const.ts`.
- Use `usePopularQuizzes` and `useDiscoverSubjects` with `curriculumKeys.subjectList` and `discover=true`. Open rooms share `libraryKeys.sessions()`.

## Data and state

- Both queries are read-only; there are no mutations and no realtime.

## Routes and access

`/home` sits under `RequireAuth` + `AppLayout` and is the default target after sign-in.

## Hazards

- "Recommended" is the public quiz list sorted by completions; nothing personalises it. Do not claim personalisation in copy or code.
- Changing `QuizCardView` or `SubjectGridView` changes browse pages too.

## V2 target

Done. Stays a thin page composed from other features' public views.

## Read next

- [Quizzes area](quizzes.md)
- [Curriculum area](curriculum.md)
- [Page and container pattern](../patterns/page-and-container.md)
