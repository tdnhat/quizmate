---
kind: fe-area
area: discover
routes: ["/home"]
backend_areas: [categories, quizzes]
exemplar: frontend/src/features/discover/components/RecommendedSection.tsx
target: "features/discover — Frontend V2 plan §6"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

The signed-in home page: a category carousel and recommended quizzes.

## Layout

- `frontend/src/pages/home/HomePage.tsx`: heading plus two sections.
- `frontend/src/features/discover/components/CategoriesSection.tsx` (`GET categories/featured` into `CategoryCarousel`), `RecommendedSection.tsx` (`useQuizzes()` into `QuizCarousel`), `SectionHeader.tsx`.

## Data and state

Reuses `categories` and `quizzes` components, API functions and hooks; it owns no API module.

## Routes and access

`/home`, signed-in only; the default target after login.

## Hazards

- "Recommended for you" is the generic quiz list from `QuizzesContext`; no backend operation personalises it. Do not claim personalisation in copy or code.
- Changes to `QuizCarousel` or `CategoryCarousel` affect browse pages too.

## V2 target

Stays a thin feature composed from shared cards and lists.

## Read next

- [Quizzes area](quizzes.md)
- [Categories area](categories.md)
