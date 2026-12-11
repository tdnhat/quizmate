using QuizMate.Domain.Enums;

namespace QuizMate.Application.Abstractions.Realtime
{
    public interface IWebSocketConnectionStore
    {
        Task StoreConnectionAsync(int userId, string connectionId, CancellationToken cancellationToken);

        Task StoreConnectionAsync(string ownerKey, string connectionId, CancellationToken cancellationToken);

        Task<bool> IsOwnedByAsync(int userId, string connectionId, CancellationToken cancellationToken);

        Task<bool> IsOwnedByAsync(string ownerKey, string connectionId, CancellationToken cancellationToken);

        Task<bool> TrySubscribeAsync(int userId, string connectionId, WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken);

        Task<bool> TrySubscribeAsync(string ownerKey, string connectionId, WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken);

        Task<bool> TryUnsubscribeAsync(int userId, string connectionId, WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken);

        Task<bool> TryUnsubscribeAsync(string ownerKey, string connectionId, WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken);

        Task<string[]> ListSubscribedConnectionsAsync(IReadOnlyCollection<int> userIds, WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken);

        Task<string[]> ListSubscribedConnectionsAsync(IReadOnlyCollection<string> ownerKeys, WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken);

        Task<string[]> ListSubscribedConnectionsAsync(WebSocketEnum.ActionType hub, string hubData, CancellationToken cancellationToken);

        Task RemoveConnectionAsync(string connectionId, CancellationToken cancellationToken);
    }
}
