using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Contracts.Realtime.WebSockets;
using QuizMate.Domain.Realtime.WebSockets;

namespace QuizMate.Infrastructure.Services.Realtime
{
    internal sealed class WebSocketConnectionControlService : IWebSocketConnectionStoreService
    {
        private readonly WebSocketConnectionCache _cache;

        public WebSocketConnectionControlService(WebSocketConnectionCache cache)
        {
            _cache = cache;
        }

        public Task StoreConnectionAsync(int userId, string connectionId)
        {
            _cache.AddConnection(userId, connectionId);
            return Task.CompletedTask;
        }

        public Task SubscribeOrUnsubscribeHubAsync(string connectionId, WebSocketSubscriptionMessage<string> data)
        {
            var subscriptionData = GetHubSubscriptionData(data);
            switch (data.MessageContentType)
            {
                case WebSocketEnum.MessageContentType.SubscribeHub:
                    _cache.AddHubs(connectionId, subscriptionData == null
                        ? new[] { WebsocketHelper.GetHubKey(data.HubType, null) }
                        : subscriptionData.Select(_ => WebsocketHelper.GetHubKey(data.HubType, _)));
                    break;
                case WebSocketEnum.MessageContentType.UnsubscribeHub:
                    _cache.RemoveHubs(connectionId
                        , subscriptionData?.Select(_ => WebsocketHelper.GetHubKey(data.HubType, _))
                        , data.HubType.ToString());
                    break;
                default:
                    throw new ArgumentOutOfRangeException(nameof(data), data.MessageContentType, "Expected SubscribeHub or UnsubscribeHub.");
            }

            return Task.CompletedTask;
        }

        public Task RemoveConnectionAsync(string connectionId)
        {
            _cache.RemoveConnection(connectionId);
            return Task.CompletedTask;
        }

        private static List<string>? GetHubSubscriptionData(WebSocketSubscriptionMessage<string> data) =>
            data.Message == null ? null : new List<string> { data.Message };
    }
}
