---
kind: fe-area
area: studio
routes: ["/studio", "/studio/matrix", "/studio/quizzes/:id", "/question-bank", "/question-bank/:itemId"]
backend_areas: [question-bank, quizzes]
exemplar: frontend/src/features/studio/studio-editor.page.tsx
target: "features/studio"
owner: frontend
status: as-built
updated: 2026-12-25
---

## Owns

Quiz authoring workspace: Studio landing (4 creation paths), draft editor with publish validation, responsive `Trợ lý AI` side panel/drawer/bottom-sheet with selective proposal apply (`questionIndices`), question bank browser/importer, and exam matrix generator backed by `POST /api/question-bank/matrix-availability`.

## Key files

- `frontend/src/features/studio/studio.api.ts` — draft save/publish, validation, question bank, matrix availability, and `useApplyAiProposalMutation`.
- `frontend/src/features/studio/studio-home.page.tsx` — entry cards and owned quizzes filter.
- `frontend/src/features/studio/studio-editor.page.tsx` — full draft editor and publish checklist.
- `frontend/src/features/studio/components/studio-ai-panel.tsx` — streaming `Trợ lý AI` panel (`460px`/`680px` desktop, drawer tablet, bottom sheet mobile).
- `frontend/src/features/studio/question-bank.page.tsx` — bank search and import.
- `frontend/src/features/studio/exam-matrix.page.tsx` — matrix builder with live cell availability.
