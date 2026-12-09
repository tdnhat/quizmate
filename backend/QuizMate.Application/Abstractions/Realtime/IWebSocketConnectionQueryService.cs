using QuizMate.Domain.Realtime.WebSockets;

namespace QuizMate.Application.Abstractions.Realtime
{
    /// <summary>
    /// Finds the open connections of users. With a hub, only the connections subscribed to that hub with
    /// <c>hubData</c> (for example a session id).
    /// </summary>
    public interface IWebSocketConnectionQueryService
    {
        Task<IList<string>> GetAsync(int userId);

        Task<IList<string>> GetAsync(int userId, WebSocketEnum.ActionType hub, string? hubData = null);

        Task<IList<string>> GetListAsync(ICollection<int> userIds);

        Task<IList<string>> GetListAsync(ICollection<int> userIds, WebSocketEnum.ActionType hub, string? hubData = null);
    }
}
