using QuizMate.Contracts.Realtime.WebSockets;

namespace QuizMate.Application.Abstractions.Realtime
{
    /// <summary>Keeps which user owns each open connection and which hubs each connection subscribed to.</summary>
    public interface IWebSocketConnectionStoreService
    {
        Task StoreConnectionAsync(int userId, string connectionId);

        /// <summary>Adds or removes a hub subscription of a stored connection; an unknown connection is ignored.</summary>
        Task SubscribeOrUnsubscribeHubAsync(string connectionId, WebSocketSubscriptionMessage<string> data);

        /// <summary>Forgets the connection and all its subscriptions.</summary>
        Task RemoveConnectionAsync(string connectionId);
    }
}
