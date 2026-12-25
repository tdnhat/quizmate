---
kind: fe-area
area: auth-public
routes: ["/", "/login", "/register", "/onboarding", "/account/complete-upgrade", "/forbidden", "*"]
backend_areas: [account]
exemplar: frontend/src/features/auth-public/login.page.tsx
target: "features/auth-public"
owner: frontend
status: as-built
updated: 2026-12-25
---

## Owns

Public landing page with Live join-code ticket (`Mã tham gia`), 1-column centered Login & Register flows across all 3 breakpoints (`1440`/`834`/`390`), role onboarding, managed-child account upgrade, and `403`/`404` screens.

## Key files

- `frontend/src/features/auth-public/auth.api.ts` — login, register, onboarding, upgrade, and public subject preview helpers.
- `frontend/src/features/auth-public/landing.page.tsx` — hero, join-code ticket, role cards, and featured subjects.
- `frontend/src/features/auth-public/login.page.tsx` — Zod-validated 1-column login card with password toggle.
- `frontend/src/features/auth-public/register.page.tsx` — 1-column registration card with role selector.
- `frontend/src/features/auth-public/onboarding.page.tsx` — post-signup setup.
- `frontend/src/features/auth-public/complete-upgrade.page.tsx` — managed-child upgrade completion.
- `frontend/src/features/auth-public/error-pages.tsx` — `ForbiddenPage` and `NotFoundPage`.
