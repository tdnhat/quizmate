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

Admin quiz management shows desktop totals for all, draft, published and archived quizzes. The attempt list and detail keep hidden scores withheld unless scoreOnly or answersRevealed is true. Answer review requires answersRevealed.

The attempt navigator uses a desktop grid, tablet strip and mobile sheet. The saved indicator depends on successful local practice storage. Personal review filters and Tutor prompts use released answers only. Recent history uses the learner’s own results.

Light Cyan quiz cards use the server thumbnail when available, then the subject illustration. Quiz detail links to the review list at `/quizzes/:quizId#reviews`. The leaderboard requires a signed-in session. Draft actions remain limited to the existing owner controls.

Browsing published quizzes, the quiz detail page, taking a quiz solo, and the result page. The detail page hosts the [leaderboards](leaderboards.md) and [reviews](reviews.md) containers and links to quiz-studio (edit) and quiz-sessions (host).

## Layout

- Routes: `QuizzesPage`, `AllQuizzesPage`, `QuizDetailPage`, `TakeQuizPage`, `QuizResultsPage` in `frontend/src/features/quizzes/lazy.ts`.
- Containers: `frontend/src/features/quizzes/containers/quizzes-overview.container.tsx` (grade-scoped discovery), `all-quizzes.container.tsx` (URL filters), `quiz-detail.container.tsx`, `take-quiz.container.tsx` (route entry: retry and solo), `quiz-attempt.container.tsx` (`QuizAttempt`, shared with assignments), `quiz-results.container.tsx`.
- Views: `frontend/src/features/quizzes/views/quiz-card.view.tsx` (`QuizCardView`, grid, compact and row layouts with thumbnail or subject artwork) and `quiz-grid.view.tsx`.
- API: `frontend/src/features/quizzes/api/quizzes.api.ts` (`quizzesApi`) calls `Quiz.GetAllQuizzes`, `Quiz.GetQuizById`, `Result.SubmitQuiz`, `Result.GetResultById`, `Result.GetMyResults` (the last for library's results tab).
- Models: `frontend/src/features/quizzes/models/request/quiz-list-filter.request.ts` (`ListQuizzesRequest`), `frontend/src/features/quizzes/models/view/quizzes-filter.model.ts` (URL ⇄ gradeId and subjectSlug), `frontend/src/features/quizzes/models/view/answer-input.model.ts` (`AnswerValue`, `AnswerFields`).

## Admin lists

Manage quizzes and All results keep their filters and pagination in the URL. Page size defaults to 20 with 50 and 100 as alternatives. All results filters by stored pass status and source. Result links open a standalone detail with a return link preserving the list query. Desktop CSV export uses selected rows on the current page. Changing the filter or page clears selection.

## Data and state

Ordering handles support drag, Escape and ArrowUp/ArrowDown. Clearing a match refocuses its select.

- Keys: `frontend/src/features/quizzes/hooks/quizzes.keys.ts` (`lists()`, `list(filter)`, `detail(id)`, `results()`, `result(id)`); hooks in `quizzes.queries.ts`. Lists use `keepPreviousData` while paging.
- Answers: `frontend/src/features/quizzes/views/answer-input.view.tsx` (`AnswerInputView`) renders all six question types, and `frontend/src/features/quizzes/utils/answer-input.utility.ts` turns an `AnswerValue` into the request fields (`answerId`, `selectedAnswerIds`, `textAnswer`, `matchingPairs`, `orderedAnswerIds`). Quiz sessions reuse both through `index.ts`. Results render per type with `result-question-review.view.tsx`, reading `submittedPayload` with `parseSubmittedPayload`; scores are decimals shown with `formatPoints`.
- `hooks/use-take-quiz-state.ts` manages answers, flags, navigation and confirmation. The map trigger shows the answered percentage. Flagging sits in the navigation footer. Only `views/attempt-timer.view.tsx` ticks, calling `onTimeUp` once. `hooks/use-submit-attempt.ts` checks uncertain submissions and returns false only for retryable failures.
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

### Pending submissions

Rejected retries retain payload and key. Both recovery paths clear deleted results (`Committed` with null ID) and notify learners.

## Read next

- [Page and container pattern](../patterns/page-and-container.md)
- [Query hooks pattern](../patterns/query-hooks.md)
- [Backend quizzes area](../../areas/quizzes.md)

## Submission and review

An offline attempt shows a connectivity notice. A paused first write keeps its submission key. On reconnect, an uncertain outcome is checked before manual resend. Never treat NotFound as proof of failure.

Result detail replays the quiz publication or assignment shuffle for the original learner. A later assignment edit can invalidate the historical order. In that case attemptOrderKnown is false and the UI identifies the publication order. Prioritizing missed questions keeps the original numbers.

Results confirm receipt and show attempt usage to student owners. Respect release flags and canRetake. Notebook practice is separate from official retakes.
