---
kind: fe-pattern
name: query-hooks
applies_to: [all]
exemplar: [frontend/src/features/quizzes/hooks/useQuizLeaderboard.ts, frontend/src/features/settings/hooks/useSettingsMutations.ts]
target: "features/<f>/hooks/<f>.keys.ts + <f>.queries.ts; global onError — Frontend V2 plan §5.2"
related: [frontend/patterns/api-module, frontend/patterns/list-states, frontend/patterns/realtime-subscription]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

A screen reads or changes server data.

## Exemplar

`useQuizLeaderboard.ts` exports a key factory (`quizLeaderboardQueryKey(quizId, top)`), gates the query with `enabled`, and writes pushes with `setQueryData`. `useSettingsMutations.ts` shows one hook per mutation with success toasts and invalidation.

## Steps

1. Export a key factory next to the hooks: `export const <thing>Key = (...args) => ["<resource>", ...args] as const`. Reuse an existing factory for the same resource.
2. One hook per query: `useQuery({ queryKey: key(...), queryFn: () => api(...), enabled })`. Include the user id only when the response differs per user.
3. One hook per mutation: `useMutation({ mutationFn, onSuccess, onError })`; invalidate through the factory prefix (`["<resource>"]`), not a copied list.
4. Read data in the page or container; pass plain values to presentational components.
5. Server data stays in Query. Do not copy it into context or `useState`.

## Checks

- `grep -rn 'queryKey: \[' frontend/src/features/<f>` shows only factory calls in new code.
- After the mutation, every screen showing that resource refreshes without reload.

## Gotchas

- Existing keys disagree (`["quiz", slug, userId]` vs `["quiz", slug]`); `setQueryData` on a key nobody reads does nothing — check `useToggleSaveQuizMutation`.
- Do not add artificial delays (the library queries wait 500 ms); use skeletons.
- `QueryClient` defaults are `staleTime` 5 min and `retry` 1; set `retry: false` for 4xx-heavy calls.

## Related

- [API module](api-module.md)
- [List states](list-states.md)
