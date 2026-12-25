---
kind: fe-area
area: personal-family
routes: ["/library", "/settings", "/family"]
backend_areas: [account, quizzes]
exemplar: frontend/src/features/personal-family/family.page.tsx
target: "features/personal-family"
owner: frontend
status: as-built
updated: 2026-12-25
---

## Owns

Saved quiz library, profile/password settings, parent-child linking (`Mã mời`, managed child creation, upgrade/reset/revoke), and Parent home dashboard with Monday 08:00 weekly digests.

## Key files

- `frontend/src/features/personal-family/personal.api.ts` — saved quizzes, profile/password, family linking, child dashboard, and weekly digest hooks.
- `frontend/src/features/personal-family/library.page.tsx` — saved quizzes with play and unsave actions, and attempt history.
- `frontend/src/features/personal-family/settings.page.tsx` — profile and security settings.
- `frontend/src/features/personal-family/family.page.tsx` — parent/student link management.
- `frontend/src/features/personal-family/parent-home.page.tsx` — Parent dashboard rendered at `/home`.
