using QuizMate.Domain.Realtime.WebSockets;

namespace QuizMate.Application.Abstractions.Realtime
{
    /// <summary>Keeps which user owns each open connection and which hubs each connection subscribed to.</summary>
    public interface IWebSocketConnectionStoreService
    {
        Task StoreConnectionAsync(int userId, string connectionId);

        Task<bool> IsOwnedByAsync(int userId, string connectionId, CancellationToken cancellationToken);

        /// <summary>Subscribes the connection only if it still belongs to the given user.</summary>
        Task<bool> TrySubscribeAsync(int userId, string connectionId, WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken);

        /// <summary>Forgets the connection and all its subscriptions.</summary>
        Task RemoveConnectionAsync(string connectionId);
    }
}
