---
kind: area
area: curriculum
route_prefix: api/curriculums
style: cqrs
test_project: backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj
exemplar: backend/QuizMate.Application/Curriculum/Commands/Subjects/SubjectCommandService.cs
owner: backend team
status: current
updated: 2026-12-15
---

## Vietnam defaults

Discover defaults to VN-MOET unless given an explicit curriculum ID before grade or featured fallback and paging. Management can still list every curriculum.

## Owns

List reads use a two-minute distributed cache with version rotation after writes. Topic keys include caller scope. Subject search and later pages bypass caching. Topic moves check ancestry with a recursive SQL query.

The knowledge taxonomy that replaced V1 categories: `Curriculum` → `Grade` (with `EducationStage`) → `Subject` → hierarchical `Topic`. Routes: `api/curriculums`, `api/grades`, `api/subjects`, `api/topics` (`CurriculumController`, `GradeController`, `SubjectController`, `TopicController`).

## Layout and features

- **Domain (`backend/QuizMate.Domain/Curriculum/`):** entities and repositories for the four levels. `Topic.CreateOfficial` makes admin-curated topics; `Topic.CreateCustom` makes a teacher's scoped topic under an official subject.
- **Application:** `backend/QuizMate.Application/Curriculum/{Commands,Queries}/{Curriculums,Grades,Subjects,Topics}/`.
- **Contracts:** `backend/QuizMate.Contracts/Curriculum/{Requests,Responses}/`.

## Persistence

Tables `curriculum`, `grade`, `subject`, `topic` (`backend/QuizMate.Infrastructure/Data/Configurations/Curriculum/`). Migrations seed the curricula only (`VN-MOET`, `US-K12`, …); grades, subjects and topics are created by admins. Slugs are unique per parent (`ux_grades_curriculum_id_slug`, subject slug per grade, official topic slug per subject, custom topic slug per owner and subject).

## Jobs and realtime

None.

## Permissions

Reads are anonymous. Writes require `Admin`, except custom topics (`api/topics/custom`), which their teacher owns. Using another teacher's custom topic in a quiz or question bank item returns `403`.

## Run and test

`backend/QuizMate.IntegrationTests/Tests/CurriculumTests.cs`. `QuizMateApiFactory` seeds one grade, subject and official topic for the whole collection and exposes their ids on `TestApi`.

## Hazards

- Quizzes, question bank items, classrooms and mastery rows reference subjects and topics; prefer `toggle-active` over delete. Deleting a subject with topics returns `409`.
- Publishing a quiz whose subject is inactive fails validation.

## Read next

- [Quizzes area](quizzes.md)
- [Question bank area](question-bank.md)

- ListAsync adds publicQuizCount from published subject revisions in a separate grouped query for the current page. Keep counts out of the curriculum cache.
