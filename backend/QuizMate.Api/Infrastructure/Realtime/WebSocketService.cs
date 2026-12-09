using Microsoft.AspNetCore.SignalR;
using QuizMate.Api.Hubs;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Contracts.Realtime.WebSockets;

namespace QuizMate.Api.Infrastructure.Realtime
{
    /// <summary>Sends realtime messages to <see cref="WebSocketHub"/> connections.</summary>
    public sealed class WebSocketService : IWebSocketService
    {
        /// <summary>The client method every message arrives on; the client reads the message's action and content type.</summary>
        public const string ReceiveMessageMethod = "ReceiveMessage";

        private readonly IHubContext<WebSocketHub> _hubContext;
        private readonly ILogger<WebSocketService> _logger;

        public WebSocketService(IHubContext<WebSocketHub> hubContext
            , ILogger<WebSocketService> logger)
        {
            _hubContext = hubContext;
            _logger = logger;
        }

        public Task SendAsync<T>(string connectionId, WebSocketMessage<T> message, CancellationToken cancellationToken = default) =>
            SendAsync(new[] { connectionId }, message, cancellationToken);

        public async Task SendAsync<T>(IEnumerable<string> connectionIds, WebSocketMessage<T> message, CancellationToken cancellationToken = default)
        {
            var connectionIdList = connectionIds.Distinct().ToList();
            if (connectionIdList.Count == 0)
            {
                return;
            }

            try
            {
                await _hubContext.Clients.Clients(connectionIdList).SendAsync(ReceiveMessageMethod, message, cancellationToken);
            }
            catch (Exception exception)
            {
                _logger.LogError(exception, "WebSocket send message fail with Exception: ");
                throw;
            }
        }
    }
}
