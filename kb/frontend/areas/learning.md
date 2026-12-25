---
kind: fe-area
area: learning
routes: ["/quizzes/:quizId/take", "/quizzes/:quizId/results/:resultId", "/learning", "/tutor"]
backend_areas: [analytics, quizzes, results]
exemplar: frontend/src/features/learning/components/quiz-runner.tsx
target: "features/learning"
owner: frontend
status: as-built
updated: 2026-12-25
---

## Owns

Solo quiz runner, graded attempt results, student learning hub (skill map, mistake notebook, smart practice), and streaming `Gia sư AI` chat.

## Key files

- `frontend/src/features/learning/learning.types.ts` — take-quiz, result, skill-map, mistake, and AI conversation types.
- `frontend/src/features/learning/learning.api.ts` — REST hooks plus `streamAiMessage` SSE client shared with Studio.
- `frontend/src/features/learning/components/quiz-runner.tsx` — reusable `QuizRunner` supporting keyboard navigation and all question types.
- `frontend/src/features/learning/take-quiz.page.tsx` — focused solo attempt screen.
- `frontend/src/features/learning/quiz-results.page.tsx` — score breakdown, explanations, and teacher feedback display.
- `frontend/src/features/learning/learning.page.tsx` — skill map, mistakes list, and smart practice generator.
- `frontend/src/features/learning/ai-tutor.page.tsx` — streaming `Gia sư AI` conversation view.
