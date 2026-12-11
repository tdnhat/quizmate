---
kind: area
area: websockets
route_prefix: /hubs/websocket
style: cqrs
test_project: backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj
exemplar: backend/QuizMate.Application/WebSockets/Commands/WebSocketConnections/WebSocketConnectionCommandService.cs
owner: backend team
status: current
updated: 2026-12-10
---

## Owns

Authenticated SignalR connection lifecycle (`WebSocketHub`), Redis-backed connection/group tracking, and outbound push abstractions shared by `quizzes`, `quiz-sessions`, and `leaderboards`.

## Layout and features

- **API (`backend/QuizMate.Api/`):** `Hubs/WebSocketHub.cs`, `Infrastructure/HubCaller.cs`, `Infrastructure/HubCallerFilter.cs`, `Infrastructure/Realtime/WebSocketService.cs`, and `Extensions/WebApplicationExtensions.cs` (`WebSocketHubPath = "/hubs/websocket"`).
- **Application:** `backend/QuizMate.Application/WebSockets/Commands/WebSocketConnections/` (`ConnectWebSocketCommand`, `DisconnectWebSocketCommand`) and abstractions in `backend/QuizMate.Application/Abstractions/Realtime/` (`IWebSocketService`, `IWebSocketConnectionStore`, `IRealtimePusher`, `WebSocketServiceExtensions`).
- **Domain enums:** `WebSocketEnum.ActionType` and `WebSocketEnum.MessageContentType` in `backend/QuizMate.Domain/Enums/RealtimeEnums.cs`.
- **Infrastructure:** `RedisWebSocketConnectionStore` (`backend/QuizMate.Infrastructure/Caching/Service/RedisWebSocketConnectionStore.cs`) and SignalR Redis backplane (`AddSignalR().AddRedisBackplane()`).

## Persistence

No PostgreSQL tables. Connection IDs, user mappings, and channel subscriptions live in Redis with expiration/cleanup managed by `RedisWebSocketConnectionStore`.

## Jobs and realtime

`WebSocketHub` handles only `OnConnectedAsync` and `OnDisconnectedAsync`:
- `OnConnectedAsync` dispatches `ConnectWebSocketCommand` to register the connection and notify the client (`WsConnected` / `NotifyConnectionId`).
- `OnDisconnectedAsync` dispatches `LeaveQuizSessionCommand` (in a `try/catch` so disconnect cleanup continues) followed by `DisconnectWebSocketCommand` in `finally`.

All live client actions go over REST (`QuizSessionController`, `QuizLeaderboardController`, `QuizController`), never hub RPC methods.

## Permissions

- `WebSocketHub` requires `[Authorize(Policy = AuthPolicies.UserOrGuestSession)]`; `AddApiAuthentication` extracts `?access_token=` from query string only on `/hubs/websocket` for both registered user JWTs and guest session JWTs.
- REST endpoints accepting `Ws-Connection-Id` verify connection ownership (`ICurrentUser.WsOwnerKey`, either `userId` or `guest:{guestId}`) through `IWebSocketConnectionStore` (`400` if missing/unowned, `409` if closed).

## Run and test

- Tested via `HubClient` (`backend/QuizMate.IntegrationTests/Infrastructure/HubClient.cs`) in `QuizSessionTests.cs`, `QuizLeaderboardTests.cs`, and `QuizTests.cs`.

## Hazards

- Never renumber existing `WebSocketEnum.MessageContentType` values; frontend clients (`frontend/src/shared/api/realtime/realtime-codes.ts`) depend on those numeric codes.
- `WebSocketHub` must inject only `ICommandDispatcher` and `ILogger<WebSocketHub>` (`LayerTests.ControllersAndHubs_InjectOnlyDispatchers`).

## Read next

- [Realtime push pattern](../patterns/realtime-push.md)
- [Jobs and realtime](../architecture/jobs-and-realtime.md)
