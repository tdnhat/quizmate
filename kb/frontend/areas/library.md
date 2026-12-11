---
kind: fe-area
area: library
routes: ["/library"]
backend_areas: [quizzes, quiz-sessions]
exemplar: frontend/src/features/library/hooks/useLibraryMutations.ts
target: "features/library (authoring quizzes, saved quizzes, result history, hosted sessions) — Frontend V2 plan §6"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

The signed-in user's own quizzes (with archive, reactivate, visibility, duplicate, publish and delete), saved quizzes, and hosted live sessions.

## Layout

- `frontend/src/pages/home/LibraryPage.tsx` renders `LibraryProvider` + `LibraryContent` from the feature barrel `frontend/src/features/library/index.ts`.
- `frontend/src/features/library/api/index.ts`: `libraryApi` (`GET quizzes/mine`, `GET saved-quizzes`, toggle and status of a saved quiz, delete).
- `frontend/src/features/library/context/LibraryContext.tsx`: active tab (`my-quizzes`, `saved`, `sessions`), search, sort and paging state.
- `frontend/src/features/library/hooks/useLibraryQueries.ts`, `useLibraryMutations.ts`, `useIsSaved.ts`.
- Components: `LibraryTabs.tsx`, `LibraryFilterBar.tsx`, `QuizList.tsx`, `QuizCard.tsx` with `quiz-card/*`, `HostedSessionsList.tsx` (`GET quiz-sessions/mine` through quiz-sessions' `sessionApi`).

## Data and state

Keys `["libraryQuizzes", params, userId]` and `["savedQuizzes", params, userId]`. Mutations call `api/quiz.ts` and `quizPublisher` directly and invalidate a shared list of keys (`invalidateQuizLists`, `invalidateChangedQuiz`).

## Routes and access

`/library`, signed-in only. Owner-only actions rely on the backend's ownership checks.

## Hazards

- Every query adds an artificial 500 ms minimum delay; do not copy it.
- `useToggleSaveQuizMutation` writes `["isSaved", quizId]`, but the reader is `["isQuizSaved", quizId, userId]`; the save badge updates only through invalidation.
- Two paths call `DELETE quizzes/{id}` (`libraryApi.deleteQuiz` and `api/quiz.ts`); change both or remove one.
- `LibrarySearch.tsx` and `utils.ts` are unused; Vietnamese and English copy are mixed here.

## V2 target

Library absorbs result history (`GET results/mine`, no caller yet) and keeps hosted sessions; mutations invalidate through a key factory.

## Read next

- [Query hooks pattern](../patterns/query-hooks.md)
- [Quiz studio area](quiz-studio.md) for publish
