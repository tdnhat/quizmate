---
kind: fe-area
area: admin
routes: ["/admin/quizzes", "/admin/results", "/admin/results/:resultId", "/admin/curriculum"]
backend_areas: [analytics, curriculum, quizzes, results]
exemplar: frontend/src/features/admin/admin-home.page.tsx
target: "features/admin"
owner: frontend
status: as-built
updated: 2026-12-25
---

## Owns

Platform administration screens for Admin users: KPI overview, quiz moderation, platform-wide result inspection, and 4-level curriculum management (curriculum, grade, subject, topic).

## Key files

- `frontend/src/features/admin/admin.api.ts` — queries for `/api/analytics/admin/dashboard`, quiz moderation, results, and curriculum CRUD.
- `frontend/src/features/admin/admin-home.page.tsx` — Admin dashboard rendered through `HomeDispatcher` at `/home`.
- `frontend/src/features/admin/admin-quizzes.page.tsx` — moderation table using `DataTable`, `ListToolbar`, and `ConfirmDialog`.
- `frontend/src/features/admin/admin-results.page.tsx` — platform result list and detail inspection.
- `frontend/src/features/admin/admin-curriculum.page.tsx` — 4-level curriculum hierarchy editor.

## Notes

All routes sit under `RequireAuth` and `RequireRole(['Admin'])`. Pending approval and reported counts display `0` until P1/P2 moderation storage is added on the backend.
