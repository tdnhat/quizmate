using QuizMate.Application.Abstractions;

namespace QuizMate.Application.WebSockets.Commands.WebSocketConnections
{
    internal interface IWebSocketConnectionCommandService : IFeatureService
    {
        Task ConnectAsync(string connectionId, CancellationToken cancellationToken);

        Task DisconnectAsync(string connectionId, CancellationToken cancellationToken);
    }
}
