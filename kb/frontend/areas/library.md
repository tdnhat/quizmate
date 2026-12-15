---
kind: fe-area
area: library
routes: ["/library"]
backend_areas: [quizzes, results, quiz-sessions]
exemplar: frontend/src/features/library/hooks/library.queries.ts
target: "features/library (authoring quizzes, saved quizzes, result history, hosted sessions) — Frontend V2 plan §6"
owner: frontend
status: as-built
updated: 2026-12-14
---

## Owns

The signed-in user's own material, in four tabs: quizzes they author (edit, duplicate, archive, reactivate, change visibility, delete), saved quizzes, result history, and hosted live sessions.

## Layout

- Route: `LibraryPage` in `frontend/src/features/library/lazy.ts`.
- Container: `frontend/src/features/library/containers/library.container.tsx` (tab from `?tab=` `mine` | `saved` | `results` | `sessions`, search, status filter, one page number per tab, delete `ConfirmDialog`).
- Views: `my-quizzes-tab.view.tsx`, `saved-quizzes-tab.view.tsx`, `my-results-tab.view.tsx`, `hosted-sessions-tab.view.tsx` under `frontend/src/features/library/views/`; quiz cards are `QuizCardView` from `@/features/quizzes`.
- API: `frontend/src/features/library/api/library.api.ts` calls `Quiz.GetMyQuizzes`, `SavedQuiz.GetSavedQuizzes`, `SavedQuiz.ToggleSaveQuiz`, `SavedQuiz.GetSavedQuizStatus`. Other tabs and actions use other features' APIs: `quizzesApi.listMyResults` (`Result.GetMyResults`), `quizSessionsApi.listMine` (`QuizSession.GetMyHostedSessions`), and `quizStudioApi` for duplicate, archive, reactivate, visibility and delete.
- Hosted Sessions receives an array from the API. The library caches the full list and slices it using the selected page size.

## Data and state

- Keys: `frontend/src/features/library/hooks/library.keys.ts` (`mine(filter)`, `saved(page, pageSize)`, `savedStatus(quizId)`, `results(page, pageSize)`, `sessions()`). Every mutation in `library.queries.ts` invalidates `libraryKeys.all` and reports success through `notify.success`.
- The URL holds the tab, filters, sort, page size and separate tab pages. Library and Manage quizzes share `frontend/src/shared/hooks/use-studio-return.ts`. Browser Back uses the original history key. Breadcrumb and archive navigation pass it as `studioReturnKey`. Focus follows the original quiz ID, then the nearest available row if filters exclude it. This position is held in memory until return or a full reload.
- Public API (`frontend/src/features/library/index.ts`): `libraryApi`, `libraryKeys`, `SavedQuizStatusResponse`, `useSavedQuizStatus` and `useToggleSavedStatus` (the quiz detail page's save toggle). Quiz-studio invalidates the shared `libraryKey` after a manual save, a publish, and on leaving after autosaves.
- Realtime: none.

## Routes and access

`/library` sits under `RequireAuth` + `AppLayout`. Owner-only actions rely on the backend's ownership checks; its 403/404 answers are shown.

## Hazards

- Quiz writes use the shared cache prefix in `frontend/src/shared/api/library-key.ts`. Importing the Library barrel here would reintroduce a cycle through Studio and quiz queries.
- `useToggleSavedQuiz` (saved tab, fixed "unsaved" toast) and `useToggleSavedStatus` (detail page, caller's toast, writes `libraryKeys.savedStatus`) share the API call; keep their invalidation in step.
- `RoutedTabs` in `frontend/src/shared/ui/routed-tabs/` was built for this kind of URL tab and is unused; the container renders its own tab buttons.
- Archive and delete change public lists too; `quizzesKeys` and `curriculumKeys` are not invalidated, so browse pages refresh only after `staleTime`.

## V2 target

Done, including result history (plan D3). Remaining: adopt `RoutedTabs` or delete it (plan §14 DoD 2).

## Read next

- [Query hooks pattern](../patterns/query-hooks.md)
- [Quiz studio area](quiz-studio.md)
- [Backend quizzes area](../../areas/quizzes.md)
