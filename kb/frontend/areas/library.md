---
kind: fe-area
area: library
routes: ["/library"]
backend_areas: [quizzes, results, quiz-sessions]
exemplar: frontend/src/features/library/hooks/library.queries.ts
target: "features/library (authoring quizzes, saved quizzes, result history, hosted sessions) — Frontend V2 plan §6"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

The signed-in user's own material, in four tabs: quizzes they author (edit, duplicate, archive, reactivate, change visibility, delete), saved quizzes, result history, and hosted live sessions.

## Layout

- Route: `LibraryPage` in `frontend/src/features/library/lazy.ts`.
- Container: `frontend/src/features/library/containers/library.container.tsx` (tab from `?tab=` `mine` | `saved` | `results` | `sessions`, search, status filter, one page number per tab, delete `ConfirmDialog`).
- Views: `my-quizzes-tab.view.tsx`, `saved-quizzes-tab.view.tsx`, `my-results-tab.view.tsx`, `hosted-sessions-tab.view.tsx` under `frontend/src/features/library/views/`; quiz cards are `QuizCardView` from `@/features/quizzes`.
- API: `frontend/src/features/library/api/library.api.ts` calls `Quiz.GetMyQuizzes`, `SavedQuiz.GetSavedQuizzes`, `SavedQuiz.ToggleSaveQuiz`, `SavedQuiz.GetSavedQuizStatus`. Other tabs and actions use other features' APIs: `quizzesApi.listMyResults` (`Result.GetMyResults`), `quizSessionsApi.listMine` (`QuizSession.GetMyHostedSessions`), and `quizStudioApi` for duplicate, archive, reactivate, visibility and delete.
- Hosted Sessions receives an array from the API. The library caches the full list and displays ten sessions per page.

## Data and state

- Keys: `frontend/src/features/library/hooks/library.keys.ts` (`mine(filter)`, `saved(page)`, `savedStatus(quizId)`, `results(page)`, `sessions(page)`). Every mutation in `library.queries.ts` invalidates `libraryKeys.all` and reports success through `notify.success`.
- Tab state is local `useState` in the container, not a reducer; the active tab is in the URL.
- Public API (`frontend/src/features/library/index.ts`): `libraryApi`, `libraryKeys`, `SavedQuizStatusResponse`; the quiz detail page uses them for the save toggle, and quiz-studio invalidates `libraryKeys.all` after save and publish.
- Realtime: none.

## Routes and access

`/library` sits under `RequireAuth` + `AppLayout`. Owner-only actions rely on the backend's ownership checks; its 403/404 answers are shown.

## Hazards

- **Feature cycle:** `library.queries.ts` imports `@/features/quiz-studio` and quiz-studio imports `@/features/library`. It works through the barrels, but do not add more; move shared keys down if the cycle grows.
- The quiz detail page builds its own save-toggle mutation with `libraryApi` instead of using `useToggleSavedQuiz`; keep the two in step (both write `libraryKeys.savedStatus`).
- `RoutedTabs` in `frontend/src/shared/ui/routed-tabs/` was built for this kind of URL tab and is unused; the container renders its own tab buttons.
- Archive and delete change public lists too; `quizzesKeys` and `curriculumKeys` are not invalidated, so browse pages refresh only after `staleTime`.

## V2 target

Done, including result history (plan D3). Remaining: adopt `RoutedTabs` or delete it (plan §14 DoD 2).

## Read next

- [Query hooks pattern](../patterns/query-hooks.md)
- [Quiz studio area](quiz-studio.md)
- [Backend quizzes area](../../areas/quizzes.md)
