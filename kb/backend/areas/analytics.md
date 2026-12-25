---
kind: area
area: analytics
route_prefix: api/analytics
style: cqrs
test_project: backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj
exemplar: backend/QuizMate.Application/Analytics/Queries/Analytics/AnalyticsQueryService.cs
owner: backend team
status: current
updated: 2026-12-10
---

## Owns

Student GET /api/analytics/progress/mine reads saved results directly. Vietnam days award 10 XP per distinct quiz (max five), excluding retries and Arcade. Goals 1/3 give no bonus. Streak includes yesterday. Retry failed reads.

`AnalyticsController` (`api/analytics`) and two classroom routes on `ClassroomController`: `GET api/classrooms/{id:int}/heatmap` and `POST api/classrooms/{id:int}/remedial-assignments`.

## Layout and features

- **Domain (`backend/QuizMate.Domain/Analytics/`):** `StudentTopicMastery` (one row per student, topic and cognitive level; `RecordAttempt` keeps a 0–100 exponential moving average weighted by source), `MistakeEntry` (one row per student and question; `RecordWrong`, `RecordCorrect` resolves it), `ParentWeeklyDigest` (one row per parent, student and week).
- **Application:** `backend/QuizMate.Application/Analytics/Queries/Analytics/AnalyticsQueryService.cs` (skill map, mistakes, heatmap, child dashboard, digests). Commands live under `backend/QuizMate.Application/Analytics/Commands/`: `SmartPractice/`, `RemedialAssignments/` (adds the assignment through `IAssignmentCreator`), `GeneratedQuizzes/GeneratedQuizBuilder.cs` (subject check, bank drafts, private published quiz) and `Analytics/` (mark digest read). Score cut-offs live in `backend/QuizMate.Application/Analytics/MasteryThresholds.cs`.
- **Metrics (`backend/QuizMate.Domain/Analytics/Metrics/`):** `MasterySourceWeight` and `StudyActivity.Summarize`, shared by the child dashboard and the digest.
- **Jobs:** `backend/QuizMate.Application/Analytics/Jobs/StudentAnalyticsManager.cs` behind `UpdateStudentAnalyticsFromResultJob`, `UpdateStudentAnalyticsFromSessionJob` and the recurring `GenerateParentWeeklyDigestsJob`.
- **Contracts:** `backend/QuizMate.Contracts/Analytics/{Requests,Responses}/`.

## Persistence

Tables `student_topic_mastery`, `mistake_entry` and `parent_weekly_digest` (`backend/QuizMate.Infrastructure/Data/Configurations/Analytics/`). Unique indexes: `ux_student_topic_mastery_student_topic_level`, `ux_mistake_entry_student_question`, `ux_parent_weekly_digest_parent_student_week`. Taxonomy FKs from mastery use `Restrict`; `mistake_entry.topic_id` uses `SetNull`.

Smart practice and remedial assignments create a private quiz and publish it at once. The draft is saved before `Quiz.Publish` because the draft and its published copy reference each other.

## Jobs and realtime

- `ResultSubmittedDomainEventHandler` enqueues `UpdateStudentAnalyticsFromResultJob`; `QuizSessionCommandService` enqueues `UpdateStudentAnalyticsFromSessionJob` when a session completes or ends. Both flush only after commit, so analytics never block a submission.
- Source weights (`MasterySourceWeight`): assignment 1.0, solo 0.9, smart practice and retry 0.85, live session 0.75. A question without `TopicId` falls back to the quiz's `PrimaryTopicId`; with neither, only the mistake is recorded.
- With background jobs enabled, set `BackgroundJobs__ReplaySessionIds__0`, `__1`, etc. to specific completed session IDs missed during a worker outage. Startup queues the distinct positive IDs. Only unprocessed sessions are claimed in the aggregate transaction. Clear the overrides after recovery to avoid redundant jobs on restart.
- `GenerateParentWeeklyDigestsJob` runs Mondays 01:00 UTC (`backend/QuizMate.Infrastructure/Hangfire/Bootstrapper.cs`). It reads active links in pages of 500 by ID and commits each page. It schedules `SendWeeklyDigestJob` one second apart, only for digests with activity and no `outbound_emails` row (`ParentWeeklyDigest.EmailKey`), so a retry sends only what is missing. Quiet weeks get an in-app digest and no email.

## Permissions

- Skill map, mistakes and smart practice read or write the current user's own data.
- Heatmap and remedial assignments require `Teacher`/`Admin` and `IClassroomPermissionChecker.EnsureCanManageAsync`.
- Child dashboard and digests require `Parent`/`Admin`; a child without an active `ParentStudentLink` to the caller returns `404`, and so does another parent's digest.

## Run and test

`backend/QuizMate.IntegrationTests/Tests/AnalyticsTests.cs` (`dotnet test backend/QuizMate.IntegrationTests --filter AnalyticsTests`). Use the worker host for Hangfire and poll for writes.

## Hazards

- Result jobs serialize per student and commit the analytics changes and processed flags together. Session jobs use a separate path.
- `StudentAnalyticsManager` caches rows staged in one run. Without the cache, two answers on the same topic and level insert duplicate mastery rows and break the unique index.
- UpdateThroughResultAsync processes pending results through the submitted result ID in attempt order. The migration treats existing attempts as processed to avoid replaying historical totals.

## Read next

- [Background job pattern](../patterns/background-job.md)
- [Results area](results.md)
- [Classrooms area](classrooms.md)

## Notebook access

ListMyMistakesAsync excludes unreleased exams before paging. Practice requires a readable current question or an incorrect answer from an active targeted assignment. Result links retain release checks.

POST /api/analytics/mistakes/check rechecks ownership and question version. ResolvePracticeJob resolves correct responses once per wrong count, inline without Hangfire. Official results and mastery stay unchanged. Heatmaps report pending classroom analytics.
