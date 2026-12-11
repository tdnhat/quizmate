using QuizMate.Contracts.Realtime.WebSockets;

namespace QuizMate.Application.Abstractions.Realtime
{
    public interface IWebSocketService
    {
        Task SendAsync<T>(string connectionId, WebSocketMessage<T> message, CancellationToken cancellationToken = default);

        Task SendAsync<T>(IEnumerable<string> connectionIds, WebSocketMessage<T> message, CancellationToken cancellationToken = default);
    }
}
