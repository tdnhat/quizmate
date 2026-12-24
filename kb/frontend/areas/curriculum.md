---
kind: fe-area
area: curriculum
routes: ["/subjects", "/subjects/:slug"]
backend_areas: [curriculum, quizzes]
exemplar: frontend/src/features/curriculum/containers/subject-detail.container.tsx
target: "features/curriculum (browse and subject picker)"
owner: frontend
status: as-built
updated: 2026-12-19
---

## Owns

The subject catalogue uses a curriculum selector and grade filter. Changing the education stage selects its first available grade. Subject pages use a desktop topic list, tablet chips and a phone selector. Only real API counts appear.

The overview previews six subjects with an expand action when the unfiltered list fits a single page. Grade counts appear only for a complete result set. Grade and search filters show all matching cards on the requested page. Each card can pass its curriculum, grade, stage and subject to a new Studio quiz.

Public curriculum browsing: the subjects overview (featured subjects, then every active subject filtered by search, curriculum and grade) and a subject's detail page with its paged quizzes, filtered by topic, difficulty and sort. It also owns `SubjectPickerContainer`, the curriculum → grade → subject (→ topic) cascade that quiz studio and the AI draft dialog use. Admin maintenance is the separate [curriculum-management](curriculum-management.md) feature. Phase 12 replaced the V1 `categories` feature with this one.

## Layout

- Routes: `SubjectsPage`, `SubjectDetailPage` in `frontend/src/features/curriculum/lazy.ts`.
- Containers: `frontend/src/features/curriculum/containers/subjects-overview.container.tsx`, `subject-detail.container.tsx`, `subject-picker.container.tsx`.
- Views: `subject-card.view.tsx`, `subject-grid.view.tsx`, `subject-quiz-card.view.tsx` under `frontend/src/features/curriculum/views/`.
- API: `frontend/src/features/curriculum/api/curriculum.api.ts` (`curriculumApi`) calls `Curriculum.GetAllCurriculums`, `Curriculum.GetGradesByCurriculum`, `Grade.GetSubjectsByGrade`, `Subject.GetSubjects`, `Subject.GetSubjectById`, `Subject.GetSubjectBySlug`, `Subject.GetTopicsBySubject` and `Quiz.GetQuizzesBySubjectSlug`.
- View models: `frontend/src/features/curriculum/models/view/subjects-filter.model.ts` and `subject-quizzes-filter.model.ts` map URL search params to requests.

## Data and state

- Keys: `frontend/src/features/curriculum/hooks/curriculum.keys.ts` (`curriculumKeys.all`, curriculums, grades, subjects, subject by id and slug, topics, subject quizzes); hooks in `curriculum.queries.ts`.
- Filters and page live in the URL on both pages.
- Public API (`frontend/src/features/curriculum/index.ts`): `curriculumApi`, `curriculumKeys`, `SubjectPickerContainer`, `useCurriculums`, `useGrades`, `useSubjects`, `useTopics`, `SubjectGridView` and the response types. Discover, quizzes, quiz-studio and curriculum-management import it.
- `SubjectQuizResponse` is a local subset of the quiz summary so this feature does not import `quizzes` (quizzes imports curriculum).
- Realtime: none.

## Routes and access

Both routes are public under `AppLayout`. `GET subjects` returns active subjects unless `isActive=false`; `subjects/{id}/topics` returns active topics plus the caller's own custom topics.

## Hazards

- Request bodies carry `EducationStage` as a number (`EDUCATION_STAGE_VALUES` in `frontend/src/shared/types/enums.ts`); responses carry the name.
- `SubjectPickerContainer` derives curriculum and grade from `GET subjects/{id}` when the caller does not know them; remount it (change its `key`) when the whole form is replaced.
- Curriculum management mutations invalidate affected public curriculum keys; quiz mutations do not, so subject quiz lists refresh after `staleTime`.

## V2 target

Keep browse and subject selection within curriculum.

## Read next

- [Query hooks pattern](../patterns/query-hooks.md)
- [List states pattern](../patterns/list-states.md)
- [Backend curriculum area](../../areas/curriculum.md)

## Vietnam interface

Public filters resolve active VN-MOET. GradeNavigationView groups grades by stage on desktop and uses one selector on mobile. Discovery respects gradeId in the URL before a matching profile grade. Explicit gradeId=all clears the profile default. The shared subject picker keeps a saved subject’s scope. Admin forms still support multiple curricula.

- Subject browsing defaults to the student profile grade. Explicit gradeId=all clears it. Only teaching personas see Studio shortcuts on subject cards. Zero public quizzes is distinct from unknown availability.
