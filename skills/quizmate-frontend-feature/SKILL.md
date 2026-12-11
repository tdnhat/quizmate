---
name: quizmate-frontend-feature
description: Implement or review a QuizMate Frontend V2 feature slice following the V2 architecture, exemplar, boundaries, and guardrails.
---

# QuizMate Frontend Feature Checklist

Use [`frontend/src/features/curriculum-management/`](../../frontend/src/features/curriculum-management/) as the reference exemplar and [`frontend/AGENTS.md`](../../frontend/AGENTS.md) for layer rules.

## Structure & Boundaries

1. **Feature folder layout**: organize into `api/`, `models/{request,response,view}/`, `configurations/`, `hooks/`, `views/`, `containers/`, `index.ts`, and `lazy.ts`.
2. **Layer boundaries**: never import from `@/layouts/**`, `@/app/**`, or deep-import `@/features/<other>/**` (use `@/features/<other>` only).
3. **Lazy routes & barrel exports**: expose route components via `lazy.ts` for `src/app/router.tsx`; expose shared types/keys/components for other features via `index.ts`.
4. **Wrapped libraries**: never import `axios` (use `@/shared/api/http-client`), `react-hot-toast` (use `@/shared/notify`), or `@microsoft/signalr` (use `@/shared/api/realtime`) directly in features.

## State, Data & Realtime

5. **Server state in TanStack Query**: define a key factory in `hooks/<f>.keys.ts`, one hook per query/mutation in `hooks/<f>.queries.ts`, and invalidate using the narrowest key. Use optimistic updates only for toggles.
6. **UI state in a reducer**: initialize via a `createInitialState()` factory and never mutate state in place.
7. **Containers compose, views render**: containers invoke hooks, handle navigation/notifications, and own dialog state; views accept props/callbacks only and never import `api/` or `hooks/`.
8. **Realtime**: subscribe via `useRealtime`, update Query cache with `setQueryData`, and register reconnect handlers where server-side group subscriptions must be renewed.

## UI, Forms & Copy

9. **Shared UI composites**: compose from `@/shared/ui/*` (`FormDialog`, `ConfirmDialog`, `DataTable`, `Pagination`, `RowActions`, `SearchBox`, `EmptyState`, `LoadError`, `PageLoader`, `RoutedTabs`, `TagInput`).
10. **Semantic tokens only**: use semantic CSS token classes (`bg-surface`, `text-text-primary`, `bg-brand`, etc.) — no raw Tailwind palette classes (`bg-slate-900`, `text-gray-500`) or hex colors in `className`.
11. **Centralized English copy**: put all visible strings in `configurations/messages.const.ts` (`*_MESSAGES`); no literal UI strings in JSX.
12. **Forms & API errors**: use React Hook Form + `zod` schemas in `configurations/`, `FormField` wrappers, disable submit while invalid/saving, and map 400/409 server errors via `useApiFormErrors`.

## States, Permissions & Verification

13. **All async states handled**: loading skeletons, empty (`none-yet` vs `no-results` with `isNarrowing`), and inline/page `LoadError` with retry.
14. **Permissions**: use `hasRole(user, 'Admin')` and record-level helpers (`owner.id === currentUser.id`); never suppress backend 403/404 responses.
15. **Accessibility**: every interactive element has a visible label or `aria-label`; test locators query by role and accessible name.
16. **Verification**: run `npm run build`, `npm run lint`, `npm run check:tailwind`, and `npm run test` after edits.
