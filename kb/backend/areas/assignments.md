---
kind: area
area: assignments
route_prefix: api/assignments
style: cqrs
test_project: backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj
exemplar: backend/QuizMate.Application/Assignments/Commands/Assignments/AssignmentCommandService.cs
owner: backend team
status: current
updated: 2026-12-20
---

## Owns

Homework pinned to a published quiz copy (`AssignmentController`, `api/assignments`; created with `POST api/classrooms/{id:int}/assignments`), submissions and the classroom gradebook (`GET api/classrooms/{id:int}/gradebook`).

## Layout and features

- **Domain:** `backend/QuizMate.Domain/Assignments/Entities/Assignment.cs` with `Create`, `Update`, `Close`, `Reopen`. Targets: whole class, one group, or selected students. Modes: `Practice` (immediate feedback) and `Exam`. `Assignment.AreAnswersRevealed(now)` is the one rule: an exam reveals answers once `DueAt` passes or the teacher closes it, and only when `ShowCorrectAnswersAfterDue` is on. `EnsureSubmittable` refuses an exam attempt (`409`) once its answers are revealed. `Assignment.Create` and `Update` normalize `StartAt` and `DueAt` to `DateTimeKind.Utc` before validation and persistence so ISO-8601 offset payloads persist cleanly to PostgreSQL `timestamp with time zone`.
- **Application:** `backend/QuizMate.Application/Assignments/{Commands,Queries}/Assignments/`. `IAssignmentCreator` (`backend/QuizMate.Application/Assignments/AssignmentCreator.cs`) is the one create path: classroom check, target validation, `Assignment.Create`. Analytics remedial assignments use it too.
- **Contracts:** `backend/QuizMate.Contracts/Assignments/{Requests,Responses}/`.

## Persistence

Table `assignment` (`backend/QuizMate.Infrastructure/Data/Configurations/Assignments/AssignmentConfiguration.cs`). `PublishedId` is pinned at creation, so later quiz edits never change an assignment. A submission is a `Result` with `AssignmentId` and `Source = Assignment`.

## Jobs and realtime

Assignment results raise `ResultSubmittedDomainEvent` like any result, so they feed leaderboards and analytics (weight 1.0).

## Permissions

Writes require `Teacher`/`Admin` and classroom management rights. `GET api/assignments/mine` lists only assignments targeted at the caller in active, unarchived classrooms; other students get `404` on an assignment not targeted at them.

## Run and test

`AssignmentExamModeTests` covers exam answer hiding and release. `AnalyticsTests` checks remedial assignment targeting through `api/assignments/mine`.

## Hazards

- Only published quizzes can be assigned; the quiz must be readable by the teacher.
- Exam answers are hidden only in `api/results` reads by the result's owner (`ResultQueryService`). A public quiz can still be taken solo for full feedback, and the mistake notebook lists wrong questions straight after an attempt; assign private quizzes for exams.
- Reopening a closed exam, or moving `DueAt` later, hides its answers again and accepts new attempts from students who may have seen them.

## Read next

- [Classrooms area](classrooms.md)
- [Results area](results.md)

## Gradebook and home

`AssignmentGrade.Summarize` groups results by assignment and student before materialization. Highest ratio wins, then highest score and lowest result ID. Select the winning ID inside the group and join to the matching result for both scores. EF Core 8 fails to translate an intermediate nested score projection here. The latest submission determines lateness. A missing attempt has null scores. Only the gradebook includes unassigned cells.

`GET /api/assignments/mine?upcoming=true&pageSize=1` selects the first open, unattempted assignment for the active student. Undated assignments follow future deadlines. The default ordering remains newest first. The take query checks access and timing before fetching pinned content. `AssignmentQuizPreparer` keeps the seeded question and answer order stable.

- GET /api/assignments/submissions pages targeted active students across managed classrooms. Filter by class, assignment, student and status before paging. Overdue means no attempt by the deadline. Scores use AssignmentGrade.Summarize.
