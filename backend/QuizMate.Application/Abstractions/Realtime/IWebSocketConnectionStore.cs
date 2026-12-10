using QuizMate.Domain.Enums;


namespace QuizMate.Application.Abstractions.Realtime
{
    public interface IWebSocketConnectionStore
    {
        Task StoreConnectionAsync(int userId, string connectionId, CancellationToken cancellationToken);

        Task<bool> IsOwnedByAsync(int userId, string connectionId, CancellationToken cancellationToken);

        /// <summary>Subscribes the connection only if it still belongs to the given user.</summary>
        Task<bool> TrySubscribeAsync(int userId, string connectionId, WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken);

        /// <summary>Unsubscribes the connection only if it belongs to the given user.</summary>
        Task<bool> TryUnsubscribeAsync(int userId, string connectionId, WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken);

        Task<string[]> ListSubscribedConnectionsAsync(IReadOnlyCollection<int> userIds, WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken);

        Task<string[]> ListSubscribedConnectionsAsync(WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken);

        /// <summary>Also removes the connection’s subscriptions.</summary>
        Task RemoveConnectionAsync(string connectionId, CancellationToken cancellationToken);
    }
}
