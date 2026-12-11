---
kind: fe-area
area: quizzes
routes: ["/quizzes", "/quizzes/all", "/quizzes/:quizSlug", "/quizzes/:quizSlug/take", "/quizzes/:quizSlug/results/:resultId"]
backend_areas: [quizzes, results]
exemplar: frontend/src/features/quizzes/containers/take-quiz.container.tsx
target: "features/quizzes (browse, detail, take, results) — Frontend V2 plan §6"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

Browsing published quizzes, the quiz detail page, taking a quiz solo, and the result page. The detail page hosts the [leaderboards](leaderboards.md) and [reviews](reviews.md) containers and links to quiz-studio (edit) and quiz-sessions (host).

## Layout

- Routes: `QuizzesPage`, `AllQuizzesPage`, `QuizDetailPage`, `TakeQuizPage`, `QuizResultsPage` in `frontend/src/features/quizzes/lazy.ts`.
- Containers: `frontend/src/features/quizzes/containers/quizzes-overview.container.tsx` (popular and recent), `all-quizzes.container.tsx` (filters in the URL), `quiz-detail.container.tsx`, `take-quiz.container.tsx`, `quiz-results.container.tsx`.
- Views: `frontend/src/features/quizzes/views/quiz-card.view.tsx` (`QuizCardView`, the one quiz card, reused by discover, categories and library) and `quiz-grid.view.tsx`.
- API: `frontend/src/features/quizzes/api/quizzes.api.ts` (`quizzesApi`) calls `Quiz.GetAllQuizzes`, `Quiz.GetQuizBySlug`, `Quiz.GetQuizzesByCategorySlug`, `Result.SubmitQuiz`, `Result.GetResultById`, `Result.GetMyResults` (the last for library's results tab).
- Models: `frontend/src/features/quizzes/models/request/quiz-list-filter.request.ts` (`ListQuizzesRequest`), `frontend/src/features/quizzes/models/view/quizzes-filter.model.ts` (URL ⇄ filter).

## Data and state

- Keys: `frontend/src/features/quizzes/hooks/quizzes.keys.ts` (`lists()`, `list(filter)`, `detail(slug)`, `results()`, `result(id)`); hooks in `quizzes.queries.ts`. Lists use `keepPreviousData` while paging.
- Taking a quiz: answers, flags, current question and the confirm dialog live in the reducer in `frontend/src/features/quizzes/hooks/use-take-quiz-state.ts` (`createInitialState()`); a timer counts elapsed time; submit posts the result and navigates to the result page.
- Save toggle on the detail page uses `libraryApi` and `libraryKeys.savedStatus`.
- Public API (`frontend/src/features/quizzes/index.ts`): `quizzesApi`, `quizzesKeys`, `ListQuizzesRequest`, quiz and result response types, `QuizCardView`, `QuizGridView`.
- Realtime: none here; the leaderboard container handles code 200.

## Routes and access

All routes sit under `RequireAuth` + `AppLayout`. Owner checks are per record (`user.id === quiz.owner.id`) and only hide actions; the backend decides.

## Hazards

- Runtime pages (take, results) must work on the **published** copy, never the draft; read the [draft/publish skill](../../../skills/quizmate-draft-publish/SKILL.md) before changing which quiz they load.
- `ListQuizzesRequest` must match `kb/api/dtos.json` (`python3 tools/kb.py show ListQuizzesRequest`); the backend ignores unknown filter fields silently.
- `quiz-detail.container.tsx` builds its save-toggle query and mutation inline instead of using library hooks.
- Quiz mutations elsewhere (library, studio) do not invalidate `quizzesKeys`; browse lists refresh after `staleTime`.
- Uncalled quiz operations (`Quiz.GetManageQuizzes`, `Quiz.GetQuizById`, `Quiz.CreateQuiz`, `Quiz.UpdateQuiz`) are listed by `python3 tools/kb.py fe-api --uncalled`; the admin quiz list is deferred (plan D3).

## V2 target

Done for structure. Leaderboards and reviews are separate features.

## Read next

- [Page and container pattern](../patterns/page-and-container.md)
- [Query hooks pattern](../patterns/query-hooks.md)
- [Backend quizzes area](../../areas/quizzes.md)
