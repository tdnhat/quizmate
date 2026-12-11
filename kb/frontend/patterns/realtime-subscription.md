---
kind: fe-pattern
name: realtime-subscription
applies_to: [quizzes, quiz-studio, quiz-sessions]
exemplar: [frontend/src/features/quizzes/hooks/useQuizLeaderboard.ts, frontend/src/services/signalr/hubs/webSocketHub.ts]
target: "one RealtimeClient per tab and useRealtime(channel, codes, handler) — Frontend V2 plan §5.2"
related: [frontend/patterns/query-hooks]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

The screen must update when the backend pushes a message (leaderboard, publish outcome, live session).

## Exemplar

`useQuizLeaderboard`: opens a `WebSocketHubConnection`, registers `hub.on(QuizLeaderboardUpdated)`, subscribes over REST with `hub.requestHeaders()`, writes the push into the query cache, re-subscribes on `WsConnected` after reconnect, and unsubscribes and stops on unmount.

## Steps

1. Check the code exists on both sides: `MessageContentType` in `webSocketHub.ts` and the backend enum and pusher (`grep -rn <CodeName> backend/QuizMate.Application backend/QuizMate.Domain`). Add the frontend enum member with the same number.
2. Type the payload from the backend message record; field names are camelCase.
3. In a hook: create the connection, register handlers before `start()`, then call the subscribe endpoint with the `Ws-Connection-Id` header.
4. Write payloads into Query with `setQueryData(key, …)`; invalidate when the push is partial.
5. On `WsConnected` after a reconnect, subscribe again.
6. Cleanup: mark inactive, remove handlers, call the unsubscribe endpoint, stop the connection.

## Checks

- `python3 tools/kb.py fe-api <CodeName>` lists your hook as a handler.
- Kill the network and restore it: the screen resumes updating.

## Gotchas

- Each hook opens its own connection today; a screen with leaderboard and session code opens two.
- Ignore messages for other resources (`message.quizId !== quizId`).
- Pushes are sent after the backend commit, so a REST read right after is consistent.

## Related

- [Backend realtime push](../../patterns/realtime-push.md)
- [Jobs and realtime](../../architecture/jobs-and-realtime.md)
