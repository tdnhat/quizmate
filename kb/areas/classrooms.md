---
kind: area
area: classrooms
route_prefix: api/classrooms
style: cqrs
test_project: backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj
exemplar: backend/QuizMate.Application/Classrooms/Commands/Classrooms/ClassroomCommandService.cs
owner: backend team
status: current
updated: 2026-12-15
---

## Owns

Teacher classrooms with a join code, roster approval and ability groups (`ClassroomController`, `api/classrooms`). The same controller hosts classroom-scoped routes owned by other areas: assignments and gradebook (assignments) and heatmap and remedial assignments (analytics).

## Layout and features

- **Domain (`backend/QuizMate.Domain/Classrooms/`):** `Classroom`, `ClassroomMember` (`Active`, `Pending`, removed), `ClassroomGroup`, `ClassroomGroupMember`.
- **Application:** `backend/QuizMate.Application/Classrooms/{Commands,Queries}/Classrooms/` and `backend/QuizMate.Application/Classrooms/ClassroomPermissionChecker.cs`, which other areas reuse.
- **Contracts:** `backend/QuizMate.Contracts/Classrooms/{Requests,Responses}/`.

## Persistence

Tables `classroom`, `classroom_member`, `classroom_group`, `classroom_group_member` (`backend/QuizMate.Infrastructure/Data/Configurations/Classrooms/`). A live `QuizSession` may carry an optional `ClassroomId`.

## Jobs and realtime

None.

## Permissions

Creating and managing require `Teacher`/`Admin`; `EnsureCanManageAsync` lets only the classroom's teacher or an admin act (`403` otherwise, `404` for a missing classroom). `EnsureCanAccessAsync` also admits active members. Any signed-in user may join with a join code; `RequireApproval` puts them in `Pending`. Join attempts share the `CodeRedemption` rate limit with family invites (20 per user per 15 minutes, `429`).

## Run and test

No dedicated test class yet; `AnalyticsTests` creates and joins classrooms through the API.

## Hazards

- Archived classrooms reject new assignments, including remedial ones.

## Read next

- [Assignments area](assignments.md)
- [Analytics area](analytics.md)

## Commands and roster reads

`ClassroomCommandService` owns classroom lifecycle and join codes. `ClassroomMemberCommandService` handles joins, approvals and removals. `ClassroomGroupCommandService` handles groups and their membership. Read paths use `EnsureReadAccessAsync` to authorize and return manager status without tracking a classroom. The member repository supplies active classroom IDs and the ordered roster for heatmaps, submissions and gradebooks.
