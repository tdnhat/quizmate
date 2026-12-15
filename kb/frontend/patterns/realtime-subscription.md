---
kind: fe-pattern
name: realtime-subscription
applies_to: [leaderboards, quiz-studio, quiz-sessions]
exemplar: [frontend/src/features/leaderboards/hooks/leaderboards.queries.ts, frontend/src/shared/api/realtime/use-realtime.ts, frontend/src/shared/api/realtime/realtime-client.ts]
target: "one RealtimeClient per tab, useRealtime writing into the Query cache — Frontend V2 plan §5.2, Appendix A.8 rules 4 and 6"
related: [frontend/patterns/query-hooks]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

A screen must update when the server pushes a message over `/hubs/websocket`.

## Exemplar

`useQuizLeaderboard`: loads the board with `useQuery`, subscribes over REST on mount and unsubscribes on unmount, listens with `useRealtime(WebSocketAction.QuizLeaderboard, [MessageContentType.QuizLeaderboardUpdated], handler, { enabled, onReconnected })`, merges each push into `leaderboardsKeys.quiz(...)` with `setQueryData`, and after a reconnect subscribes again and invalidates the key, since pushes sent while offline are lost.

## Steps

1. Find the code in `frontend/src/shared/api/realtime/realtime-codes.ts` (0–2 control, 100–107 session, 200 leaderboard, 300–301 publish); `python3 tools/kb.py fe-api <CodeName>` lists current handlers. Add a code there only when the backend adds it.
2. Make sure the tab is connected: `realtimeClient.connect(token)` with the user or guest token. The connection id then rides on every `httpClient` request as `Ws-Connection-Id`.
3. Server-side subscriptions are REST calls (`POST …/subscription`); their failures are surfaced (state or `notify.error`), never swallowed.
4. Listen with `useRealtime(channel, codes, handler, { enabled, onReconnected })`; filter payloads by id before writing.
5. Write pushes into the Query cache with `setQueryData`; views read the query, never the hub.
6. Re-subscribe in `onReconnected` when the server-side subscription must be renewed, then reload (invalidate the key, or re-join and apply the response) to catch what was missed.

## Checks

- One connection per tab: no feature imports `@microsoft/signalr`.
- After a push the view updates without a refetch; after a reconnect it keeps updating.

## Gotchas

- `useRealtime` only registers a handler; it does not connect. A screen that never calls `connect` (today the leaderboard on quiz detail) gets pushes only if another screen in the tab connected.
- Host and participate still keep pushed state in `useState`; the target is the Query cache.
- Never renumber codes; the backend owns them ([backend realtime push](../../patterns/realtime-push.md)).

## Related

- [Query hooks](query-hooks.md)
- [Leaderboards area](../areas/leaderboards.md)
