---
kind: fe-area
area: reviews
routes: ["/quizzes/:quizId/reviews/:reviewId"]
backend_areas: [quizzes]
exemplar: frontend/src/features/reviews/containers/quiz-reviews.container.tsx
target: "features/reviews (plan decision D3)"
owner: frontend
status: as-built
updated: 2026-12-19
---

## Owns

The quiz review list opens at `/quizzes/:quizId#reviews`. Eligible visitors write inline on desktop and in a dialog on smaller screens. Editing and deletion keep their confirmation flows. Individual review URLs remain unchanged.

Review mutations set skipGlobalError because local handlers already report failures.

Quiz reviews: the rating summary, the paged review list, and writing, editing and deleting the signed-in user's own review. Review links open a standalone page under the quiz ID.

## Layout

- Container: `frontend/src/features/reviews/containers/quiz-reviews.container.tsx` (`QuizReviewsContainer`, props `quizId`, `canReview`), exported from `frontend/src/features/reviews/index.ts`. It holds the review form dialog (`FormDialog`) and the delete `ConfirmDialog`.
- Views: `frontend/src/features/reviews/views/review-summary.view.tsx`, `review-list.view.tsx` (edit and delete only on rows whose `authorId` is the current user).
- Schema: `frontend/src/features/reviews/configurations/review.schema.ts` (rating 1–5, comment up to 1,000 characters); copy in `messages.const.ts`.
- API: `frontend/src/features/reviews/api/reviews.api.ts` calls `QuizReview.GetReviews`, `QuizReview.GetSummary`, `QuizReview.Submit`, `QuizReview.Update`, `QuizReview.Delete`. `QuizReview.GetReview` loads one review by both IDs, with a separate key per viewer. Missing or mismatched records are not rendered.

## Data and state

The summary labels each star distribution bar with the rating and count. With no reviews the average is unavailable.

- Keys: `frontend/src/features/reviews/hooks/reviews.keys.ts` (`byQuiz(quizId)`, `list(quizId, page)`, `summary(quizId)`); every mutation in `reviews.queries.ts` invalidates `reviewsKeys.byQuiz(quizId)`, refreshing list and summary together.
- Page number and the open dialog are local state in the container.
- Mutation failures go to `notify.error`; the dialogs stay open on failure.
- Realtime: none.

## Routes and access

Published public quizzes support anonymous review links. The list appears on `/quizzes/:quizId`. The detail page passes `canReview={!isOwner}`, so owners cannot review their own quiz; the backend enforces the same rule and its refusal is shown.

## Hazards

- The backend's review operations sit under the `quizzes` backend area (`QuizReviewController`); look them up with `python3 tools/kb.py fe-api QuizReview`.
- Field errors from the backend are not mapped to the form fields yet; only the toast shows them.
- Quiz rating fields on quiz cards come from the quiz response, not from `reviewsKeys`; they update only when the quiz queries refetch.

## V2 target

Done (D3 included reviews in V2 scope).

## Read next

- [Dialog and confirm pattern](../patterns/dialog-and-confirm.md)
- [Quizzes area](quizzes.md)
- [Backend quizzes area](../../areas/quizzes.md)
