using QuizMate.Application.Abstractions.Messaging;

namespace QuizMate.Application.WebSockets.Commands.WebSocketConnections
{
    /// <summary>A realtime connection opened: stores it for the current user.</summary>
    public record ConnectWebSocketCommand(string ConnectionId) : ICommand;

    /// <summary>A realtime connection closed: forgets it and its hub subscriptions.</summary>
    public record DisconnectWebSocketCommand(string ConnectionId) : ICommand;

    internal sealed class ConnectWebSocketCommandHandler : ICommandHandler<ConnectWebSocketCommand, Unit>
    {
        private readonly IWebSocketConnectionCommandService _service;

        public ConnectWebSocketCommandHandler(IWebSocketConnectionCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(ConnectWebSocketCommand command, CancellationToken cancellationToken)
        {
            await _service.ConnectAsync(command.ConnectionId, cancellationToken);
            return Unit.Value;
        }
    }

    internal sealed class DisconnectWebSocketCommandHandler : ICommandHandler<DisconnectWebSocketCommand, Unit>
    {
        private readonly IWebSocketConnectionCommandService _service;

        public DisconnectWebSocketCommandHandler(IWebSocketConnectionCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(DisconnectWebSocketCommand command, CancellationToken cancellationToken)
        {
            await _service.DisconnectAsync(command.ConnectionId, cancellationToken);
            return Unit.Value;
        }
    }
}
