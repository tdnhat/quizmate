---
kind: fe-area
area: shared
routes: []
backend_areas: []
exemplar: frontend/src/shared/ui/data-table.tsx
target: "shared"
owner: frontend
status: as-built
updated: 2026-12-25
---

## Owns

Cross-feature foundation: HTTP client, error normalization, auth guards/storage, SignalR realtime client and numeric codes, Vietnamese formatting and enum labels, responsive hooks, and Light Cyan UI primitives.

## Key files

- `frontend/src/shared/api/` — `http-client.ts`, `api-error.ts`, `problem-details.ts`, `notifications-adapter.ts`.
- `frontend/src/shared/auth/` — `guards.tsx`, `use-session.ts`, `session.queries.ts`, `token-storage.ts`, `guest-token-storage.ts`.
- `frontend/src/shared/realtime/` — `realtime-client.ts`, `realtime-codes.ts`.
- `frontend/src/shared/constants/enums.ts` — Vietnamese labels and badge tones (no raw internal enums leaked).
- `frontend/src/shared/lib/` — `cn.ts`, `format.ts` (`Asia/Ho_Chi_Minh`, uppercase join codes).
- `frontend/src/shared/hooks/` — `use-breakpoint.ts`, `use-unsaved-changes.ts`.
- `frontend/src/shared/ui/` — barrel `index.ts` exporting `Button`, `Card`, `DataTable`, `Dialog`, `ConfirmDialog`, `EmptyState`, `LoadError`, `Pagination`, `StatusBadge`, `ArcadeHudBar`, and form controls.
- Use `Tabs` with TabList and TabPanel for local panels. Keep route navigation as links. FilterChip exposes selection through aria-pressed. PromptChip runs an action without a selected state.
