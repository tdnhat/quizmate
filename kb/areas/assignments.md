---
kind: area
area: assignments
route_prefix: api/assignments
style: cqrs
test_project: backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj
exemplar: backend/QuizMate.Application/Assignments/Commands/Assignments/AssignmentCommandService.cs
owner: backend team
status: current
updated: 2026-12-10
---

## Owns

Homework pinned to a published quiz copy (`AssignmentController`, `api/assignments`; created with `POST api/classrooms/{id:int}/assignments`), submissions and the classroom gradebook (`GET api/classrooms/{id:int}/gradebook`).

## Layout and features

- **Domain:** `backend/QuizMate.Domain/Assignments/Entities/Assignment.cs` with `Create`, `Update`, `Close`, `Reopen`. Targets: whole class, one group, or selected students. Modes: `Practice` (immediate feedback) and `Exam` (answers hidden until due or release).
- **Application:** `backend/QuizMate.Application/Assignments/{Commands,Queries}/Assignments/`.
- **Contracts:** `backend/QuizMate.Contracts/Assignments/{Requests,Responses}/`.

## Persistence

Table `assignment` (`backend/QuizMate.Infrastructure/Data/Configurations/Assignments/AssignmentConfiguration.cs`). `PublishedId` is pinned at creation, so later quiz edits never change an assignment. A submission is a `Result` with `AssignmentId` and `Source = Assignment`.

## Jobs and realtime

Assignment results raise `ResultSubmittedDomainEvent` like any result, so they feed leaderboards and analytics (weight 1.0).

## Permissions

Writes require `Teacher`/`Admin` and classroom management rights. `GET api/assignments/mine` lists only assignments targeted at the caller in active, unarchived classrooms; other students get `404` on an assignment not targeted at them.

## Run and test

No dedicated test class yet; `AnalyticsTests` checks remedial assignment targeting through `api/assignments/mine`.

## Hazards

- Only published quizzes can be assigned; the quiz must be readable by the teacher.

## Read next

- [Classrooms area](classrooms.md)
- [Results area](results.md)
