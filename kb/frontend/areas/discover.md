---
kind: fe-area
area: discover
routes: ["/home"]
backend_areas: [curriculum, quizzes]
exemplar: frontend/src/features/discover/containers/discover.container.tsx
target: "features/discover, a thin page over shared cards"
owner: frontend
status: as-built
updated: 2026-12-19
---

## Owns

The Studio panel opens a new quiz, resumes the first draft or unpublished revision among the 20 newest projects, and links to the question bank for teachers and admins or Studio templates for other users. Public recommendations support saving, practice and duplication into Studio.

The signed-in home page: up to six subjects from the first nonempty group (grade, featured, active) and up to six public quiz suggestions.

## Layout

- Route: `HomePage` in `frontend/src/features/discover/lazy.ts`.
- Container: `frontend/src/features/discover/containers/discover.container.tsx`.
- Views: `frontend/src/features/discover/views/discover-quizzes.view.tsx` (renders `QuizCardView` from `@/features/quizzes`), `discover-section-header.view.tsx`; subjects render with `SubjectGridView` from `@/features/curriculum`.
- Copy: `frontend/src/features/discover/configurations/messages.const.ts`.
- Use `usePopularQuizzes` and `useDiscoverSubjects` with `curriculumKeys.subjectList` and `discover=true`. Open rooms share `libraryKeys.sessions()`.

## Data and state

Give setup and practice resume distinct React keys so a session refresh unmounts setup after grade selection. Recent attempts link by result ID and show elapsed time. Show points only for released answers with a positive maximum.

- Students without a grade can choose their grade and favorite subjects or dismiss setup on Home. Account mutations refresh the session. The prompt never intercepts direct links. Teacher and parent home views keep their existing workflows.

- One unfinished untimed solo attempt can be resumed in the current tab for 24 hours. The draft is bound to the student, quiz and published copy. Submission, dismissal or logout removes it. Timed practice, assignments and retries are excluded.

## Routes and access

`/home` sits under `RequireAuth` + `AppLayout` and is the default target after sign-in.

## Hazards

- For students, interleave new quizzes for the first three favorite subjects, then fill with popular quizzes for that grade. Deduplicate by quiz ID. Without a grade, show general suggestions.
- Changing `QuizCardView` or `SubjectGridView` changes browse pages too.

## V2 target

Done. Stays a thin page composed from other features' public views.

## Read next

- [Quizzes area](quizzes.md)
- [Curriculum area](curriculum.md)
- [Page and container pattern](../patterns/page-and-container.md)
