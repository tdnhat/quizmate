---
kind: fe-digest
owner: frontend
status: as-built
updated: 2026-12-25
---

# QuizMate Frontend Digest

[Knowledge base](../README.md) · [Shared contracts](../shared/README.md) · [Frontend areas](areas/) · [UI implementation](architecture/frontend-design-system.md)

Greenfield React 19 + TypeScript + Vite 6 + Tailwind CSS v4 frontend using the **Light Cyan** design system (`frontend/README.md`).

## App Shell & Routing

- Entry and providers live in `frontend/src/app/providers.tsx` (`RootProviders`, `AppRouteError`).
- Route table lives in `frontend/src/app/router.tsx` with role-based home dispatch in `frontend/src/app/home-dispatcher.tsx`.
- All path constants and builders live in `frontend/src/config/routes.ts` (`APP_ROUTES`).
- Layout shells live in `frontend/src/layouts/app-shell.tsx` (`AppShell`), `frontend/src/layouts/focused-layout.tsx` (`FocusedLayout`), and `frontend/src/layouts/nav-config.ts`.
- Auth guards live in `frontend/src/shared/auth/guards.tsx` (`RequireAuth`, `RequireGuest`, `RequireRole`).

## API, Errors & Realtime

- Axios instance with auth token header and error normalization lives in `frontend/src/shared/api/http-client.ts`, `frontend/src/shared/api/api-error.ts`, and `frontend/src/shared/api/problem-details.ts`.
- Each feature keeps its own typed API/Query module (`frontend/src/features/*/*.api.ts`).
- Notifications currently use the typed no-op adapter `frontend/src/shared/api/notifications-adapter.ts` until `/api/notifications` ships.
- SignalR connection and numeric event codes live in `frontend/src/shared/realtime/realtime-client.ts` and `frontend/src/shared/realtime/realtime-codes.ts`.

## Formatting & Shared UI

- Vietnamese date/time (`Asia/Ho_Chi_Minh`), join-code uppercase formatting, and weekly digest label live in `frontend/src/shared/lib/format.ts`.
- Enum-to-Vietnamese label and badge tone maps live in `frontend/src/shared/constants/enums.ts`.
- Reusable primitives (`Button`, `Card`, `DataTable`, `Dialog`, `ConfirmDialog`, `EmptyState`, `LoadError`, `Pagination`, `StatusBadge`, `ArcadeHudBar`) are exported from `frontend/src/shared/ui/index.ts`.
- Dev-only design-system showcase is mounted at `/__ui` via `frontend/src/app/ui-gallery.page.tsx`.

## Documentation

See [frontend README](../../frontend/README.md) for scripts and directory overview.
