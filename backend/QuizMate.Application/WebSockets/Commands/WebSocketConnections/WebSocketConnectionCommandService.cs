using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Contracts.Realtime.WebSockets;
using QuizMate.Domain.Helpers;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.WebSockets.Commands.WebSocketConnections
{
    internal sealed class WebSocketConnectionCommandService : IWebSocketConnectionCommandService
    {
        private readonly ILogger<WebSocketConnectionCommandService> _logger;
        private readonly ICurrentUser _currentUser;
        private readonly IWebSocketConnectionStore _webSocketConnectionStore;
        private readonly IWebSocketService _webSocketService;

        public WebSocketConnectionCommandService(ILogger<WebSocketConnectionCommandService> logger
            , ICurrentUser currentUser
            , IWebSocketConnectionStore webSocketConnectionStore
            , IWebSocketService webSocketService)
        {
            _logger = logger;
            _currentUser = currentUser;
            _webSocketConnectionStore = webSocketConnectionStore;
            _webSocketService = webSocketService;
        }

        public async Task ConnectAsync(string connectionId, CancellationToken cancellationToken)
        {
            await _webSocketConnectionStore.StoreConnectionAsync(_currentUser.WsOwnerKey, connectionId, cancellationToken);
            if (!_currentUser.IsGuest)
            {
                await _webSocketConnectionStore.TrySubscribeAsync(_currentUser.WsOwnerKey
                    , connectionId
                    , WebSocketEnum.ActionType.AccountUpdates
                    , "v1"
                    , cancellationToken);
            }
            _logger.LogDebug("WS connected connection: {ConnectionId}", connectionId);

            var message = new WebSocketMessage<WebSocketMessageData<string>>
            {
                Action = WebSocketEnum.ActionType.WsConnectionId.ToValue(),
                Data = new WebSocketMessageData<string>
                {
                    MessageContentType = WebSocketEnum.MessageContentType.WsConnected,
                    Message = connectionId,
                    SenderId = connectionId,
                },
            };
            await _webSocketService.SendAsync(connectionId, message, cancellationToken);
        }

        public async Task DisconnectAsync(string connectionId, CancellationToken cancellationToken)
        {
            await _webSocketConnectionStore.RemoveConnectionAsync(connectionId, cancellationToken);
            _logger.LogDebug("WS disconnected connection: {ConnectionId}", connectionId);
        }
    }
}
