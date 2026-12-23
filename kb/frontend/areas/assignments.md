---
kind: fe-area
area: assignments
routes: ["/submissions", "/assignments", "/classrooms/:classroomId/assignments", "/assignments/:assignmentId", "/assignments/:assignmentId/take"]
backend_areas: [assignments, classrooms, results, quizzes]
exemplar: frontend/src/features/assignments/hooks/assignments.queries.ts
target: "features/assignments"
owner: frontend
status: as-built
updated: 2026-12-20
---

## Owns

Status controls preserve search parameters. A managed assignment summarizes assigned students, submissions, on-time submissions, mean best pass rate and unstarted work. On phones, the submission count sits beside the assignment title and each row links to the student. The student detail shows the permitted read-only submission summary. The timed attempt uses the shared quiz navigator with a desktop submit action in the side panel.

Student and classroom assignment lists, targeting, schedules, manager actions, submission summaries and gradebook. The assignment form converts local wall times to UTC and sends the quiz ID only on creation.

## Attempt lifecycle

- Teacher submission review uses bestResultId and isPassed from the same attempt. Check student, assignment and result IDs before displaying answers.
Fetch the assignment and its pinned take payload under a separate user and assignment key. `useAssignmentAttempt` gates unavailable states via `canStart` and `availability` with localized messages before calling `api.take`. QuizAttempt preserves server ordering and sends the expected attempt count with the result. After an ambiguous response, check the caller's latest result before retrying. A stale count is rejected under the submission lock. The result view uses answersRevealed from the server.

## Home and realtime

`useUpcomingAssignments` requests one item on page one with the upcoming filter. Query keys group records and active attempts separately under the signed-in account. Access changes reset records and revalidate the active attempt without clearing its editor. `useCheckAttempt` checks submission recovery against fresh detail. Requests, responses and grouped list state live in separate model folders.

- Teachers and admins open /submissions. URL filters and paging survive a student detail visit. Refetch on focus, hide failed results and return to classrooms on loss of access.
