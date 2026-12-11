---
kind: fe-area
area: discover
routes: ["/home"]
backend_areas: [curriculum, quizzes]
exemplar: frontend/src/features/discover/containers/discover.container.tsx
target: "features/discover, a thin page over shared cards — Frontend V2 plan §6"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

The signed-in home page: up to six featured subjects (falling back to the first six active subjects) and six popular public quizzes.

## Layout

- Route: `HomePage` in `frontend/src/features/discover/lazy.ts`.
- Container: `frontend/src/features/discover/containers/discover.container.tsx`.
- Views: `frontend/src/features/discover/views/discover-quizzes.view.tsx` (renders `QuizCardView` from `@/features/quizzes`), `discover-section-header.view.tsx`; subjects render with `SubjectGridView` from `@/features/curriculum`.
- Copy: `frontend/src/features/discover/configurations/messages.const.ts`.
- No API module: `frontend/src/features/discover/hooks/discover.queries.ts` calls `curriculumApi` (`Subject.GetSubjects`, featured first) and `quizzesApi` (`Quiz.GetAllQuizzes`) through their feature barrels.

## Data and state

- Keys: `frontend/src/features/discover/hooks/discover.keys.ts` (`discoverKeys.subjects()`, `recommendedQuizzes()`).
- Both queries are read-only; there are no mutations and no realtime.

## Routes and access

`/home` sits under `RequireAuth` + `AppLayout` and is the default target after sign-in.

## Hazards

- "Recommended" is the public quiz list sorted by completions; nothing personalises it. Do not claim personalisation in copy or code.
- The same data is cached under `discoverKeys` and under `quizzesKeys`/`curriculumKeys`; invalidating those does not refresh the home page until `staleTime` passes.
- `frontend/src/features/discover/index.ts` has no importer (`unreferencedFiles`); it only exports `discoverKeys`.
- Changing `QuizCardView` or `SubjectGridView` changes browse pages too.

## V2 target

Done. Stays a thin page composed from other features' public views.

## Read next

- [Quizzes area](quizzes.md)
- [Curriculum area](curriculum.md)
- [Page and container pattern](../patterns/page-and-container.md)
