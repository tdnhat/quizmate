# QuizMate Frontend V2 Guidance

This directory contains the QuizMate React + TypeScript + Vite frontend following the V2 architecture in [docs/frontend-v2-plan.md](../docs/frontend-v2-plan.md).

## Layer Architecture & Boundaries

Dependencies flow strictly downward, enforced by `eslint.config.js` (`no-restricted-imports`):

```
config  →  lib  →  shared  →  shared/ui  →  features  →  layouts  →  app
```

- `src/config/`: environment (`env.ts`), endpoint dictionaries (`api-endpoints.ts`), and route builders (`app-routes.ts`). Cannot import `@/**`.
- `src/lib/`: pure framework-agnostic utilities (`cn.ts`, `entity-id.ts`, `format.ts`, `query-string.ts`, `server-date.ts`).
- `src/shared/`:
  - `api/`: `httpClient` (sole owner of `axios`), `ApiError`, `problem-details`, `paging`, and `realtime/` (`realtimeClient`, `useRealtime`, sole owner of `@microsoft/signalr`).
  - `auth/`: `useSession`, token storage, guest token storage, `permissions`, and route guards (`RequireAuth`, `RequireGuest`, `RequireRole`).
  - `notify/`: `notify` and `Toaster` (sole owner of `react-hot-toast`).
  - `forms/`: `FormField` wrappers, `useApiFormErrors`, and shared `zod-messages.ts`.
  - `ui/`: Astryx-backed primitives (`@astryxdesign/core@0.7.22` + `@astryxdesign/theme-neutral`), temporary Radix fallbacks (`dialog`, `alert-dialog`, `popover`, `dropdown-menu`, `select`, `sheet`, `Slot`), and QuizMate composites (`PageLoader`, `EmptyState`, `LoadError`, `ConfirmDialog`, `FormDialog`, `DataTable`, `Pagination`, `RowActions`, `SearchBox`, `RoutedTabs`, `TagInput`).
- `src/features/<name>/`: vertical feature slices. Cross-feature imports must go through `@/features/<name>` (`index.ts`); internal imports use relative paths.
- `src/layouts/`: `AppLayout`, `AuthLayout`, `PlayLayout`, `PublicLayout`, and error pages (`ForbiddenPage`, `NotFoundPage`).
- `src/app/`: `App`, `queryClient`, `AppErrorBoundary`, `router.tsx` (imports routes only from `@/features/*/lazy`).

## Feature Structure & Exemplar

Reference implementation: [`src/features/curriculum-management/`](src/features/curriculum-management/).

Every feature follows:
- `api/<f>.api.ts`: typed `httpClient` calls using `config/api-endpoints.ts`.
- `models/{request,response,view}/`: typed DTOs and view models.
- `configurations/`: `messages.const.ts` (English UI copy; no literal UI strings in JSX), zod schemas, table columns.
- `hooks/`: `<f>.keys.ts` (TanStack Query key factory), `<f>.queries.ts` (query & mutation hooks), UI reducers (`createInitialState()`).
- `views/`: presentational components receiving props and callbacks; never import `api/` or `hooks/`.
- `containers/`: compose hooks, dialogs, notifications, and views.
- `index.ts` (public exports for other features) and `lazy.ts` (lazy-loaded route exports for `router.tsx`).

## Key Conventions

- **Server state**: TanStack Query only; invalidate via `<f>.keys.ts`. Optimistic updates only on toggles.
- **Realtime**: Subscribe via `useRealtime` and patch Query cache with `setQueryData`; views never subscribe to SignalR directly.
- **Styling**: Use semantic design tokens (`bg-surface`, `text-text-primary`, `border-border-default`, `bg-brand`, etc.) from `src/styles/theme.css`. `npm run check:tailwind` fails on raw palette classes or hex colors in `src/layouts` and `src/features` above `scripts/check-tailwind.baseline.json`. The baseline only shrinks: after removing violations, run `npm run check:tailwind -- --update-baseline` and commit it; never raise it.
- **No silent failures**: a request outside TanStack Query rethrows, calls `notify.error`, or carries a `//` comment on why ignoring is safe. A bare `.catch(() => {})` is not allowed; `silentCatches` in `kb/frontend/areas.json` must stay 0.
- **One validator per rule set**: client checks that mirror a backend rule live in one pure function in the feature's `utils/` (example: `quiz-studio/utils/validate-for-publish.utility.ts`), with unit tests; its errors and the backend's render through the same view. The backend answer is final.
- **Verification**: a change to a user flow adds or updates its rows in [VERIFICATION.md](VERIFICATION.md) and runs them on desktop and phone viewports.
- **Dates**: Parse with `parseServerDate` (`src/lib/server-date.ts`) and format via `src/lib/format.ts`.

## Commands

Run from `frontend/` (or via Docker `node:20-alpine` if Node is not on the host PATH):

```bash
npm run dev             # Start Vite dev server
npm run build           # Type-check (tsc -b) + Vite production build
npm run lint            # ESLint + layer boundary checks
npm run check:tailwind  # Guardrail against raw palette/hex classes
npm run test            # Run Vitest unit & component suites
npm run check           # lint + test + check:tailwind + build (what CI runs)
```

CI runs `.github/workflows/frontend-checks.yml` on pull requests that touch `frontend/`, `kb/` or `tools/kb*.py`: the `npm run check` steps plus `python3 tools/kb.py check`. After changing routes, API modules or feature folders, run `python3 tools/kb.py generate` from the repository root and commit the generated `kb/frontend/*.json`.
