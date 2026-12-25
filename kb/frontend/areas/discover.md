---
kind: fe-area
area: discover
routes: ["/subjects", "/subjects/:slug", "/quizzes", "/quizzes/all", "/quizzes/by-slug/:slug", "/quizzes/:quizId", "/quizzes/:quizId/reviews/:reviewId"]
backend_areas: [curriculum, leaderboards, quizzes]
exemplar: frontend/src/features/discover/quiz-detail.page.tsx
target: "features/discover"
owner: frontend
status: as-built
updated: 2026-12-25
---

## Owns

Student home dashboard, subject catalogue, quiz discovery/filtering, quiz detail with leaderboard and reviews, and review detail page.

## Key files

- `frontend/src/features/discover/discover.types.ts` — shared paging, subject, topic, quiz summary (`QuizSummaryItem`), review, and progress types.
- `frontend/src/features/discover/discover.api.ts` — queries for subjects, quizzes, leaderboards, reviews, saved status, and upcoming assignments.
- `frontend/src/features/discover/components/quiz-card.tsx` — shared `QuizCard` component.
- `frontend/src/features/discover/student-home.page.tsx` — Student dashboard at `/home` with daily progress, assignments, Arcade, subjects and suggested quizzes.
- `frontend/src/features/discover/components/subject-cover.ts` — local cover fallback for subjects and quiz cards.
- `frontend/src/features/discover/subjects.page.tsx` and `subject-detail.page.tsx` — subject directory and topic/quiz breakdown.
- `frontend/src/features/discover/quizzes.page.tsx`, `quiz-detail.page.tsx`, and `review-detail.page.tsx` — browsing, detail, leaderboard, and review views.
