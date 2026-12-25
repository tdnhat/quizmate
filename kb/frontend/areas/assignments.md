---
kind: fe-area
area: assignments
routes: ["/assignments", "/assignments/:assignmentId", "/assignments/:assignmentId/take", "/classrooms/:classroomId/assignments", "/submissions", "/assignments/:assignmentId/submissions/:studentId"]
backend_areas: [assignments, results]
exemplar: frontend/src/features/assignments/assignment-detail.page.tsx
target: "features/assignments"
owner: frontend
status: as-built
updated: 2026-12-25
---

## Owns

Classroom assignments for students and teachers, timed attempt runner, submission listings, and per-submission detail with teacher feedback (`PUT /api/results/{id}/feedback`).

## Key files

- `frontend/src/features/assignments/assignments.api.ts` — assignment CRUD, attempt queries, submissions, and `useSaveTeacherFeedbackMutation`.
- `frontend/src/features/assignments/assignments.page.tsx` — assignment list.
- `frontend/src/features/assignments/assignment-detail.page.tsx` — assignment overview and actions.
- `frontend/src/features/assignments/assignment-take.page.tsx` — focused timed attempt screen.
- `frontend/src/features/assignments/submissions.page.tsx` — teacher submissions list.
- `frontend/src/features/assignments/submission-detail.page.tsx` — submission breakdown and teacher feedback editor.
