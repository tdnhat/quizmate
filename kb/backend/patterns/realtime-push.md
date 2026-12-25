---
kind: pattern
name: realtime-push
applies_to: [quizzes, quiz-sessions, leaderboards, websockets]
exemplar: [backend/QuizMate.Application/Leaderboards/Realtime/QuizLeaderboardRealtimePusher.cs, backend/QuizMate.Api/Hubs/WebSocketHub.cs]
architecture: backend/architecture/jobs-and-realtime.md
related: [backend/patterns/background-job, backend/areas/websockets, backend/areas/quiz-sessions]
owner: backend team
status: current
updated: 2026-12-21
---

## When

Sending live updates to connected SignalR clients after a database commit or background job completes.

## Exemplar

`QuizLeaderboardRealtimePusher` (`backend/QuizMate.Application/Leaderboards/Realtime/QuizLeaderboardRealtimePusher.cs`): pushes `QuizLeaderboardUpdated` to channel subscribers via `IWebSocketService` and swallows/logs transport failures.

## Steps

1. Add any new action or message type to `WebSocketEnum.ActionType` / `MessageContentType` in `backend/QuizMate.Domain/Enums/RealtimeEnums.cs` without renumbering existing entries.
2. Define `I<Feature>RealtimePusher : IRealtimePusher` under `backend/QuizMate.Application/<Area>/Realtime/`. Use a public contract for public job constructors. See [scoped registration](../architecture/cqrs.md#feature-services-and-registration).
3. Implement `<Feature>RealtimePusher` using `IWebSocketConnectionStore` and `IWebSocketService` (`WebSocketServiceExtensions`), sending flat Contracts DTOs (`*Message` or `*Response`).
4. Invoke the pusher **only after** `SaveChangesAsync` / `ExecuteTransactionAsync` commits, or from a background job flushed by `TransactionalJobFlushInterceptor`.
5. Wrap outbound SignalR calls in `try/catch` and log warnings so disconnected clients never abort a job or committed request.

## Checks

- Verify `frontend/src/shared/realtime/realtime-codes.ts` lists the code and that the feature handlers found by `python3 tools/kb.py fe-api <CodeName>` handle the action and numeric `MessageContentType`.
- `QuizLeaderboardTests` / `QuizSessionTests` assert SignalR payloads via `HubClient`.

## Gotchas

- Never inject `ICurrentUser` into a pusher invoked from a background job.
- `WebSocketHub` handles connection lifecycle only; client commands go over REST controllers, not hub methods.

## Related

`patterns/background-job`, `areas/websockets`, `areas/quiz-sessions`.
