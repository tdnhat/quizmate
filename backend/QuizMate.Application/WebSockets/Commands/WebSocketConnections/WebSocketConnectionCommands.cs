using QuizMate.Application.Abstractions.Messaging;

namespace QuizMate.Application.WebSockets.Commands.WebSocketConnections
{
    public record ConnectWebSocketCommand(string ConnectionId) : ICommand;

    public record DisconnectWebSocketCommand(string ConnectionId) : ICommand;

    internal sealed class ConnectWebSocketCommandHandler : ICommandHandler<ConnectWebSocketCommand, Unit>
    {
        private readonly IWebSocketConnectionCommandService _webSocketConnectionCommandService;

        public ConnectWebSocketCommandHandler(IWebSocketConnectionCommandService webSocketConnectionCommandService)
        {
            _webSocketConnectionCommandService = webSocketConnectionCommandService;
        }

        public async Task<Unit> HandleAsync(ConnectWebSocketCommand command, CancellationToken cancellationToken)
        {
            await _webSocketConnectionCommandService.ConnectAsync(command.ConnectionId, cancellationToken);
            return Unit.Value;
        }
    }

    internal sealed class DisconnectWebSocketCommandHandler : ICommandHandler<DisconnectWebSocketCommand, Unit>
    {
        private readonly IWebSocketConnectionCommandService _webSocketConnectionCommandService;

        public DisconnectWebSocketCommandHandler(IWebSocketConnectionCommandService webSocketConnectionCommandService)
        {
            _webSocketConnectionCommandService = webSocketConnectionCommandService;
        }

        public async Task<Unit> HandleAsync(DisconnectWebSocketCommand command, CancellationToken cancellationToken)
        {
            await _webSocketConnectionCommandService.DisconnectAsync(command.ConnectionId, cancellationToken);
            return Unit.Value;
        }
    }
}
