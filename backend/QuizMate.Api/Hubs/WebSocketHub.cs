using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using QuizMate.Api.Infrastructure;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.QuizSessions.Commands.SessionParticipants;
using QuizMate.Application.WebSockets.Commands.WebSocketConnections;

namespace QuizMate.Api.Hubs
{
    [Authorize(Policy = AuthPolicies.UserOrGuestSession)]
    public class WebSocketHub : Hub
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly ILogger<WebSocketHub> _logger;

        public WebSocketHub(ICommandDispatcher commandDispatcher
            , ILogger<WebSocketHub> logger)
        {
            _commandDispatcher = commandDispatcher;
            _logger = logger;
        }

        public override async Task OnConnectedAsync()
        {
            await _commandDispatcher.SendAsync(new ConnectWebSocketCommand(Context.ConnectionId), Context.ConnectionAborted);
            await base.OnConnectedAsync();
        }

        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            var connectionId = Context.ConnectionId;
            try
            {
                await _commandDispatcher.SendAsync(new LeaveQuizSessionCommand(connectionId));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "WS disconnect could not leave the sessions of connection {ConnectionId}", connectionId);
            }
            finally
            {
                await _commandDispatcher.SendAsync(new DisconnectWebSocketCommand(connectionId));
            }
            await base.OnDisconnectedAsync(exception);
        }
    }
}
