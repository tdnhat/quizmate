using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.WebSockets
{
    internal sealed class AccountRealtimePusher : IAccountRealtimePusher
    {
        private readonly IWebSocketConnectionStore _webSocketConnectionStore;
        private readonly IWebSocketService _webSocketService;
        private readonly ILogger<AccountRealtimePusher> _logger;

        public AccountRealtimePusher(IWebSocketConnectionStore webSocketConnectionStore
            , IWebSocketService webSocketService
            , ILogger<AccountRealtimePusher> logger)
        {
            _webSocketConnectionStore = webSocketConnectionStore;
            _webSocketService = webSocketService;
            _logger = logger;
        }

        public async Task NotifyAsync(IEnumerable<int> userIds, WebSocketEnum.MessageContentType code)
        {
            const WebSocketEnum.ActionType channel = WebSocketEnum.ActionType.AccountUpdates;
            foreach (var users in userIds.Distinct().Chunk(500))
            {
                try
                {
                    var connections = await _webSocketConnectionStore.ListSubscribedConnectionsAsync(users
                        , channel
                        , "v1"
                        , CancellationToken.None);
                    if (connections.Length > 0)
                    {
                        // A refresh hint only. REST reauthorizes every read, including after revocation.
                        await _webSocketService.SendHubMessageAsync(connections, channel, code, new { version = 1 }, null);
                    }
                }
                catch (Exception ex)
                {
                    // Keep notifying later chunks. Recipients missed here recover through REST.
                    _logger.LogWarning(ex, "Could not deliver {Code} after commit", code);
                }
            }
        }
    }
}
