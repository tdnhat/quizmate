---
kind: fe-area
area: quizzes
routes: ["/quizzes", "/quizzes/all", "/quizzes/:quizSlug", "/quizzes/:quizSlug/take", "/quizzes/:quizSlug/results/:resultId"]
backend_areas: [quizzes, results, leaderboards]
exemplar: frontend/src/features/quizzes/hooks/useQuizLeaderboard.ts
target: "features/quizzes (browse, detail, take, results), features/leaderboards, features/reviews — Frontend V2 plan §6"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

Browsing published quizzes, the quiz detail page with its live leaderboard, taking a quiz solo, and the result page.

## Layout

- API: `frontend/src/api/quiz.ts` (also holds studio and library calls), `frontend/src/api/leaderboard.ts`, `frontend/src/api/result.ts`; types in `frontend/src/types/quiz.ts`.
- Browse: `pages/home/quizzes/QuizzesPage.tsx` (recent and popular), `AllQuizzesPage.tsx` (filters via `QuizzesContext`), cards in `features/quizzes/components/quiz-card/`.
- Detail: `frontend/src/pages/home/quizzes/QuizDetailPage.tsx` fetches `["quiz", slug, userId]`, wraps `TakeQuizProvider`, renders `components/quiz-detail/*` including `QuizLeaderboardPanel.tsx`.
- Take: `TakeQuizPage.tsx` + `contexts/TakeQuizContext.tsx` (answers, flags, timer, `POST results`) + `components/take-quiz/*`.
- Results: `QuizResultsPage.tsx` + `contexts/QuizResultsContext.tsx` (`GET results/{id}`) + `components/quiz-results/*`.

## Data and state

`QuizzesContext` sits at the app root and owns the `["all-quizzes", filters]` query. `useQuizLeaderboard` is the clean example: key factory, query, and realtime pushes written into the cache.

## Routes and access

All signed-in. The leaderboard is `[Authorize]` on the backend and is only queried when signed in.

## Hazards

- `QuizFilters` sends parameters `ListQuizzesRequest` does not have; they are ignored silently.
- Runtime pages pin the published copy: `TakeQuizProvider` is keyed by `quiz.id:publishedId`; keep that key when changing the provider.
- Three `QuizCard` components exist (here, library, participant); see `kb/frontend/overlay.json`.
- Reviews have backend operations and no UI (`python3 tools/kb.py fe-api --uncalled Review`).

## V2 target

Split leaderboards and reviews into their own features, move data out of contexts into query hooks, use shared list states and one quiz card.

## Read next

- [Realtime subscription pattern](../patterns/realtime-subscription.md)
- [Page and container pattern](../patterns/page-and-container.md)
- [Backend quizzes area](../../areas/quizzes.md)
