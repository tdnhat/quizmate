---
kind: fe-area
area: quizzes
routes: ["/quizzes", "/quizzes/all", "/quizzes/:quizId", "/quizzes/:quizId/take", "/quizzes/:quizId/results/:resultId", "/quizzes/by-slug/:slug", "/admin/quizzes", "/admin/results", "/admin/results/:resultId"]
backend_areas: [quizzes, results]
exemplar: frontend/src/features/quizzes/containers/quiz-attempt.container.tsx
target: "features/quizzes (browse, detail, take, results)"
owner: frontend
status: as-built
updated: 2026-12-19
---

## Owns

Browsing published quizzes, the quiz detail page, taking a quiz solo, and the result page. The detail page hosts the [leaderboards](leaderboards.md) and [reviews](reviews.md) containers and links to quiz-studio (edit) and quiz-sessions (host).

## Layout

- Routes: `QuizzesPage`, `AllQuizzesPage`, `QuizDetailPage`, `TakeQuizPage`, `QuizResultsPage` in `frontend/src/features/quizzes/lazy.ts`.
- Containers: `frontend/src/features/quizzes/containers/quizzes-overview.container.tsx` (grade-scoped discovery), `all-quizzes.container.tsx` (URL filters), `quiz-detail.container.tsx`, `take-quiz.container.tsx` (route entry: retry and solo), `quiz-attempt.container.tsx` (`QuizAttempt`, shared with assignments), `quiz-results.container.tsx`.
- Views: `frontend/src/features/quizzes/views/quiz-card.view.tsx` (`QuizCardView`, grid, compact and row layouts with thumbnail or subject artwork) and `quiz-grid.view.tsx`.
- API: `frontend/src/features/quizzes/api/quizzes.api.ts` (`quizzesApi`) calls `Quiz.GetAllQuizzes`, `Quiz.GetQuizById`, `Result.SubmitQuiz`, `Result.GetResultById`, `Result.GetMyResults` (the last for library's results tab).
- Models: `frontend/src/features/quizzes/models/request/quiz-list-filter.request.ts` (`ListQuizzesRequest`), `frontend/src/features/quizzes/models/view/quizzes-filter.model.ts` (URL ⇄ gradeId and subjectSlug), `frontend/src/features/quizzes/models/view/answer-input.model.ts` (`AnswerValue`, `AnswerFields`).

## Admin lists

Manage quizzes and All results keep their filters and pagination in the URL. Page size defaults to 20 with 50 and 100 as alternatives. All results filters by stored pass status and source. The result drawer uses `resultDrawer` in router state and supports adjacent pages. Direct links open a standalone detail page. CSV export uses selected rows on the current page. Changing the filter or page clears selection.

## Data and state

- Keys: `frontend/src/features/quizzes/hooks/quizzes.keys.ts` (`lists()`, `list(filter)`, `detail(id)`, `results()`, `result(id)`); hooks in `quizzes.queries.ts`. Lists use `keepPreviousData` while paging.
- Answers: `frontend/src/features/quizzes/views/answer-input.view.tsx` (`AnswerInputView`) renders all six question types, and `frontend/src/features/quizzes/utils/answer-input.utility.ts` turns an `AnswerValue` into the request fields (`answerId`, `selectedAnswerIds`, `textAnswer`, `matchingPairs`, `orderedAnswerIds`). Quiz sessions reuse both through `index.ts`. Results render per type with `result-question-review.view.tsx`, reading `submittedPayload` with `parseSubmittedPayload`; scores are decimals shown with `formatPoints`.
- Taking a quiz: answers, flags, current question and the confirm dialog live in the reducer in `frontend/src/features/quizzes/hooks/use-take-quiz-state.ts` (`createInitialState()`). `views/attempt-timer.view.tsx` owns the one-second tick, so only the clock re-renders, and calls `onTimeUp` once. `hooks/use-submit-attempt.ts` posts the result, handles an unknown outcome for assignments by checking submission status and resolves to false only when the player should retry; it never rejects.
- Result lists (`listMyResults`, `allResults`) return `ResultSummaryResponse` (`quizId`, `quizTitle`, totals); only the detail read returns `ResultResponse`.
- Detail save toggle: Library's `useToggleSavedStatus`. Admin filters: `mappers/admin-list.mapper.ts`.
- Public API (`frontend/src/features/quizzes/index.ts`): `quizzesApi`, `quizzesKeys`, `ListQuizzesRequest`, quiz and result response types, `QuizCardView`, `QuizGridView`.
- Realtime: none here; the leaderboard container handles code 200.

## Routes and access

Browse and detail are public. Taking quizzes and reading results require authentication. The three admin routes also require Admin. The management list uses `Quiz.GetManageQuizzes` and opens Studio. `Result.GetAllResults` is mapped to summary rows before caching. The detail screen fetches the individual result. Owner checks are per record (`user.id === quiz.owner.id`) and only hide actions; the backend decides.

## Hazards

- Runtime pages (take, results) must work on the **published** copy, never the draft; read the [draft and publish pattern](../../patterns/draft-publish.md) before changing which quiz they load.
- `ListQuizzesRequest` must match `kb/api/dtos.json` (`python3 tools/kb.py show ListQuizzesRequest`); the backend ignores unknown filter fields silently.
- `quiz-detail.container.tsx` builds its save-toggle query and mutation inline instead of using library hooks.
- Quiz mutations elsewhere (library, studio) do not invalidate `quizzesKeys`; browse lists refresh after `staleTime`.
- Quiz slugs are gone: `GET quizzes/by-slug/{slug}` returns 410 and summaries carry no slug, so routes use the quiz id (`parseEntityId`).
- Ordering items arrive in their correct order; the take screen shuffles them with `seededShuffle` before showing them. Ordering answers must list every item.
- The result list and detail require `answersRevealed === true` before displaying scores or answer feedback.
- Studio uses the draft and publish endpoints. The legacy create and update operations are compatibility APIs.

## V2 target

Done for structure. Leaderboards and reviews are separate features.

## Read next

- [Page and container pattern](../patterns/page-and-container.md)
- [Query hooks pattern](../patterns/query-hooks.md)
- [Backend quizzes area](../../areas/quizzes.md)

### Pending submissions
A rejected resend preserves the original payload and submission key. A committed submission with an explicit null result ID means the result was deleted. Both the attempt and pre-route recovery clear the pending entry and inform the learner without opening a result page.
