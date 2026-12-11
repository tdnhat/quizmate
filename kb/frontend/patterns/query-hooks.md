---
kind: fe-pattern
name: query-hooks
applies_to: [all]
exemplar: [frontend/src/features/curriculum-management/hooks/curriculum-management.keys.ts, frontend/src/features/curriculum-management/hooks/curriculum-management.queries.ts]
target: "<f>.keys.ts key factory + <f>.queries.ts hooks; global onError — Frontend V2 plan Appendix A.8"
related: [frontend/patterns/api-module, frontend/patterns/list-states, frontend/patterns/realtime-subscription]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

Reading or changing server data. Server data lives only in TanStack Query, never in React context or component state.

## Exemplar

`curriculumManagementKeys` builds every key from `all` (`['curriculum-management']`) through `lists()` to `list(filter)`. `curriculum-management.queries.ts` has one hook per query or mutation; mutations invalidate `curriculumManagementKeys.all` and the browse feature's `curriculumKeys.all`, and the two toggles patch every cached list page optimistically with rollback.

## Steps

1. `hooks/<f>.keys.ts`: `all` first, then functions that extend it; include every input of the query (filter, page, id) in the key.
2. `hooks/<f>.queries.ts`: `useQuery({ queryKey: <f>Keys.x(...), queryFn: () => <f>Api.x(...) , enabled })`; use `placeholderData: keepPreviousData` for paged lists.
3. Mutations: `onSuccess` invalidates the narrowest key that covers the change; when another feature shows the same records, invalidate its exported `<other>Keys.all`.
4. Optimistic updates only for toggles: `cancelQueries`, snapshot with `getQueriesData`, `setQueryData`, roll back in `onError`.
5. Let the global `onError` in `frontend/src/app/query-client.ts` report failures unless the screen shows them itself.

## Checks

- No inline array keys; `grep queryKey: \[` in a feature finds nothing.
- Defaults: `staleTime` 30 s, `retry` 1 for queries, 0 for mutations.

## Gotchas

- The same data cached under two factories (discover vs quizzes and curriculum) does not refresh together; invalidate both or reuse one key.
- `useSession()` reads `sessionKeys.me()` from `frontend/src/shared/auth/session.queries.ts`; account mutations invalidate that key, not a feature key.
- Hooks nobody calls (`useSessionDetails`, `useCreateSessionMutation`) are recorded in `kb/frontend/overlay.json`; delete rather than copy them.

## Related

- [API module](api-module.md)
- [Realtime subscription](realtime-subscription.md)
