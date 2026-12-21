---
kind: fe-area
area: analytics
routes: ["/learning", "/classrooms/:classroomId/heatmap"]
backend_areas: [analytics, classrooms, assignments, quizzes]
exemplar: frontend/src/features/analytics/hooks/analytics.queries.ts
target: "features/analytics"
owner: frontend
status: as-built
updated: 2026-12-13
---

## Owns

The learning dashboard places personal Studio projects alongside the skill map and links to the mistake notebook with /learning#mistakes. Progress colors use the API strengths and weaknesses. Notebook actions open the original quiz or start practice for that quiz.

An empty map without a subject prompts for a subject. Practice controls appear after selection.

My learning shows mastery by subject, topic and cognitive level. The notebook uses server-side filtering and pagination. The skill map distinguishes no attempts, pending work, and attempts without topic data. Pending maps trigger bounded polling. The notebook reloads in place when pending work ends: its query key holds only the filter, and `useLearning` invalidates it when `hasPendingAnalytics` turns false. Types live in `models/request` and `models/response`; the barrel exports `SkillMapResponse` and `TopicMasteryResponse` for the family dashboard.

Smart practice creates a private quiz and passes the publication ID to the take screen. The quiz query isolates that publication from ordinary quiz detail data.

The class heatmap is manager-only. The table includes numeric scores and attempts. Blank cells are excluded from threshold selection. The server selects recipients using unrounded averages when the teacher confirms, then the client invalidates assignments and navigates to the new assignment.
