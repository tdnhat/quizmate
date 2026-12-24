---
kind: fe-area
area: library
routes: ["/library/host", "/library"]
backend_areas: [quizzes, results, quiz-sessions]
exemplar: frontend/src/features/library/hooks/library.queries.ts
target: "features/library (authoring quizzes, saved quizzes, result history, hosted sessions)"
owner: frontend
status: as-built
updated: 2026-12-20
---

## Owns

The Live picker shows the two newest hosted sessions (one below desktop) and links to the full history. Published quiz search and paging are independent of session history.

The saved tab links to quiz detail from the title and to the attempt from the main action. The unqualified library URL still opens authored quizzes.

The signed-in user's own material, in four tabs: quizzes they author (edit, duplicate, archive, reactivate, change visibility, delete), saved quizzes, result history, and hosted live sessions.

## Layout

Below 30rem of available width, the four tabs form two rows. Keep one create action in the page header when owned quizzes are empty.

- Route: `LibraryPage` in `frontend/src/features/library/lazy.ts`.
- Container: `frontend/src/features/library/containers/library.container.tsx` (tab from `?tab=` `mine` | `saved` | `results` | `sessions`, search, status filter, one page number per tab, delete `ConfirmDialog`).
- Views: `my-quizzes-tab.view.tsx`, `saved-quizzes-tab.view.tsx`, `my-results-tab.view.tsx`, `hosted-sessions-tab.view.tsx` under `frontend/src/features/library/views/`; quiz cards are `QuizCardView` from `@/features/quizzes`.
- API: `frontend/src/features/library/api/library.api.ts` calls `Quiz.GetMyQuizzes`, `SavedQuiz.GetSavedQuizzes`, `SavedQuiz.ToggleSaveQuiz`, `SavedQuiz.GetSavedQuizStatus`. Other tabs and actions use other features' APIs: `quizzesApi.listMyResults` (`Result.GetMyResults`), `quizSessionsApi.listMine` (`QuizSession.GetMyHostedSessions`), and `quizStudioApi` for duplicate, archive, reactivate, visibility and delete.
- Hosted Sessions receives an array from the API. The library caches the full list and slices it using the selected page size.

## Data and state

Published rows with hasUnpublishedChanges show a separate warning badge. Status and visibility remain independent.

- Keys: `frontend/src/features/library/hooks/library.keys.ts` (`mine(filter)`, `saved(page, pageSize)`, `savedStatus(quizId)`, `results(page, pageSize)`, `sessions()`). Every mutation in `library.queries.ts` invalidates `libraryKeys.all` and reports success through `notify.success`.
- The URL holds the tab, filters, sort, page size and separate tab pages. Library and Manage quizzes share `frontend/src/shared/hooks/use-studio-return.ts`. Browser Back uses the original history key. Breadcrumb and archive navigation pass it as `studioReturnKey`. Focus follows the original quiz ID, then the nearest available row if filters exclude it. This position is held in memory until return or a full reload.
- Public API (`frontend/src/features/library/index.ts`): `libraryApi`, `libraryKeys`, `SavedQuizStatusResponse`, `useSavedQuizStatus` and `useToggleSavedStatus` (the quiz detail page's save toggle). Quiz-studio invalidates the shared `libraryKey` after a manual save, a publish, and on leaving after autosaves.
- Realtime: none.

## Routes and access

`/library` sits under `RequireAuth` + `AppLayout`. Owner-only actions rely on the backend's ownership checks; its 403/404 answers are shown.

## Hazards

- Quiz writes use the shared cache prefix in `frontend/src/shared/api/library-key.ts`. Importing the Library barrel here would reintroduce a cycle through Studio and quiz queries.
- `useToggleSavedStatus` serves quiz cards and the detail page. A synchronous guard per hook instance drops repeated activation until the mutation settles, including while it is paused offline. The hook writes `libraryKeys.savedStatus`, refreshes the library and lets the caller provide feedback. The saved tab has its own guard in `useSavedQuizActions`.
- Archive and delete change public lists too; `quizzesKeys` and `curriculumKeys` are not invalidated, so browse pages refresh only after `staleTime`.

## V2 target

Done, including result history (plan D3).

## Read next

- [Query hooks pattern](../patterns/query-hooks.md)
- [Quiz studio area](quiz-studio.md)
- [Backend quizzes area](../../areas/quizzes.md)

- /library/host searches the user’s published quizzes and forwards one selection to the existing start-host-session route.

Visibility changes require confirmation and refresh the draft, library, subject catalogue, quiz detail and discovery queries.
