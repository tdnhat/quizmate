---
kind: fe-area
area: classrooms
routes: ["/classrooms", "/classrooms/:classroomId", "/classrooms/:classroomId/heatmap"]
backend_areas: [analytics, classrooms]
exemplar: frontend/src/features/classrooms/classroom-detail.page.tsx
target: "features/classrooms"
owner: frontend
status: as-built
updated: 2026-12-25
---

## Owns

Teacher home KPI dashboard, classroom creation and joining, roster/group/invite management, and topic mastery heatmap.

## Key files

- `frontend/src/features/classrooms/classrooms.api.ts` — classroom CRUD, membership actions, heatmap, and `useTeacherDashboardQuery` (`/api/analytics/teacher/dashboard`).
- `frontend/src/features/classrooms/teacher-home.page.tsx` — Teacher dashboard rendered at `/home`.
- `frontend/src/features/classrooms/classrooms.page.tsx` — classroom list and create/join dialogs.
- `frontend/src/features/classrooms/classroom-detail.page.tsx` — tabs for members, groups, invite codes, and assignments.
- `frontend/src/features/classrooms/heatmap.page.tsx` — student-by-topic mastery grid.
