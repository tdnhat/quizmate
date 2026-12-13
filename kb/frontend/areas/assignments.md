---
kind: fe-area
area: assignments
routes: ["/assignments", "/classrooms/:classroomId/assignments", "/assignments/:assignmentId", "/assignments/:assignmentId/take"]
backend_areas: [assignments, classrooms, results, quizzes]
exemplar: frontend/src/features/assignments/hooks/assignments.queries.ts
target: "features/assignments"
owner: frontend
status: as-built
updated: 2026-12-13
---

## Owns

Student and classroom assignment lists, targeting, schedules, manager actions, submission summaries and gradebook. The assignment form converts local wall times to UTC and sends the quiz ID only on creation.

## Attempt lifecycle

Fetch the assignment and its pinned take payload under a separate user and assignment key. QuizAttempt preserves server ordering and sends the expected attempt count with the result. After an ambiguous response, check the caller's latest result before retrying. A stale count is rejected under the submission lock. The result view uses answersRevealed from the server.
