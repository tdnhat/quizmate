using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Contracts.Realtime.WebSockets;
using QuizMate.Domain.Helpers;
using QuizMate.Domain.Realtime.WebSockets;

namespace QuizMate.Application.WebSockets.Commands.WebSocketConnections
{
    internal sealed class WebSocketConnectionCommandService : IWebSocketConnectionCommandService
    {
        private readonly ILogger<WebSocketConnectionCommandService> _logger;
        private readonly ICurrentUser _currentUser;
        private readonly IWebSocketConnectionStoreService _wsConnectionStoreService;
        private readonly IWebSocketService _wsService;

        public WebSocketConnectionCommandService(ILogger<WebSocketConnectionCommandService> logger
            , ICurrentUser currentUser
            , IWebSocketConnectionStoreService wsConnectionStoreService
            , IWebSocketService wsService)
        {
            _logger = logger;
            _currentUser = currentUser;
            _wsConnectionStoreService = wsConnectionStoreService;
            _wsService = wsService;
        }

        /// <summary>
        /// Stores the connection, then tells the client its id: the client sends REST requests only after this
        /// message, so a join never arrives before the connection it subscribes is stored.
        /// </summary>
        public async Task ConnectAsync(string connectionId, CancellationToken cancellationToken)
        {
            await _wsConnectionStoreService.StoreConnectionAsync(_currentUser.Id, connectionId);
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
            await _wsService.SendAsync(connectionId, message, cancellationToken);
        }

        public async Task DisconnectAsync(string connectionId, CancellationToken cancellationToken)
        {
            await _wsConnectionStoreService.RemoveConnectionAsync(connectionId);
            _logger.LogDebug("WS disconnected connection: {ConnectionId}", connectionId);
        }
    }
}
