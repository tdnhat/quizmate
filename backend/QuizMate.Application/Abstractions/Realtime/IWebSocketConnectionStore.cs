using QuizMate.Domain.Realtime.WebSockets;

namespace QuizMate.Application.Abstractions.Realtime
{
    /// <summary>Keeps connection owners and subscriptions shared by all API instances.</summary>
    public interface IWebSocketConnectionStore
    {
        Task StoreConnectionAsync(int userId, string connectionId, CancellationToken cancellationToken);

        Task<bool> IsOwnedByAsync(int userId, string connectionId, CancellationToken cancellationToken);

        /// <summary>Subscribes the connection only if it still belongs to the given user.</summary>
        Task<bool> TrySubscribeAsync(int userId, string connectionId, WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken);

        Task<string[]> ListSubscribedConnectionsAsync(IReadOnlyCollection<int> userIds, WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken);

        /// <summary>Forgets the connection and all its subscriptions.</summary>
        Task RemoveConnectionAsync(string connectionId, CancellationToken cancellationToken);
    }
}
