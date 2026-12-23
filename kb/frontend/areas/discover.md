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

Teacher Home displays teaching classes and on-time submissions from the managed list, alongside existing assignment, studio and live room actions.

Student Home uses the Light Cyan rail and header, a daily quiz ring from the progress API and the next assignment. Subject accuracy is total correct divided by total attempts across returned skill rows. It is omitted when analytics are pending, unavailable, stale for another student or missing attempts. The Live code form opens at `/home#join`.

Home follows the assigned default persona. Students see upcoming work, skill and mistake summaries, a live room form, up to six featured practice quizzes filterable by subject, attempt history and subjects. Teachers see Studio, question bank, the first 20 active classes with up to three assignments for the selected class, a heatmap link and open rooms. Admin Home links to quiz management, system results and curriculum. Parents without children see one link prompt. Others select a child for seven-day metrics. Reject mismatched dashboard and skill-map IDs and remove reports on access loss.

Home, navigation and the header omit simulated metrics, tasks, feedback and schedules. An unlinked parent sees a link to Family.

## Layout

The student dashboard pairs Study Tutor with a compact link to the skill map and mistake notebook. The full mastery breakdown remains in Learning.

- Route: `HomePage` in `frontend/src/features/discover/lazy.ts`.
- Container: `frontend/src/features/discover/containers/discover.container.tsx`.
- Views: `frontend/src/features/discover/views/discover-quizzes.view.tsx` (compact quiz rows), `dashboard.tsx` and `discover-section-header.view.tsx`.
- Copy: `frontend/src/features/discover/configurations/messages.const.ts`.
- Use `usePopularQuizzes` and `useDiscoverSubjects` with `curriculumKeys.subjectList` and `discover=true`. Open rooms share `libraryKeys.sessions()`.

## Data and state

Give setup and practice resume distinct React keys so a session refresh unmounts setup after grade selection. Recent attempts link by result ID and show elapsed time. Show points only for released answers with a positive maximum.

- Students without a grade can choose their grade and favorite subjects or dismiss setup on Home. Account mutations refresh the session. The prompt never intercepts direct links. Other personas do not mount student setup.

- One unfinished untimed solo attempt can be resumed in the current tab for 24 hours. The draft is bound to the student, quiz and published copy. Submission, dismissal or logout removes it. Timed practice, assignments and retries are excluded.

## Routes and access

`/home` sits under `RequireAuth` + `AppLayout` and is the default target after sign-in.

## Hazards

- For students, prioritize weak topics and favorite subjects, then fill with recent practice for that grade. Filter the six visible cards locally. New practice drafts include an optional question count for the saved-answer progress bar. Older drafts still resume. Study Tutor opens in a dialog. Deduplicate by quiz ID. Without a grade, show general suggestions.
- Changing `QuizCardView` or `SubjectGridView` changes browse pages too.

## V2 target

Done. Stays a thin page composed from other features' public views.

## Read next

- [Quizzes area](quizzes.md)
- [Curriculum area](curriculum.md)
- [Page and container pattern](../patterns/page-and-container.md)

Student suggestions prioritize available due work, eligible notebook practice, then weaker topics, subject preferences and grade-level practice. practiceOnly excludes exam settings and unreleased classroom exams. Ignore failed sources and deduplicate by quiz ID.
