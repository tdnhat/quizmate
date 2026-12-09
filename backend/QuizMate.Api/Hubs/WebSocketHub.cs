using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.QuizSessions.Commands.SessionParticipants;
using QuizMate.Application.WebSockets.Commands.WebSocketConnections;

namespace QuizMate.Api.Hubs
{
    /// <summary>
    /// The realtime connection. Clients only receive here: they send changes over REST with this connection's id in
    /// the Ws-Connection-Id header, and the use case pushes every message through <c>IWebSocketService</c> as
    /// <see cref="Infrastructure.Realtime.WebSocketService.ReceiveMessageMethod"/>. The hub stores the connection
    /// when it opens and, when it closes, lets its participants leave and forgets it.
    /// </summary>
    [Authorize]
    public class WebSocketHub : Hub
    {
        private readonly ICommandDispatcher _commands;
        private readonly ILogger<WebSocketHub> _logger;

        public WebSocketHub(ICommandDispatcher commands
            , ILogger<WebSocketHub> logger)
        {
            _commands = commands;
            _logger = logger;
        }

        public override async Task OnConnectedAsync()
        {
            await _commands.SendAsync(new ConnectWebSocketCommand(Context.ConnectionId), Context.ConnectionAborted);
            await base.OnConnectedAsync();
        }

        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            var connectionId = Context.ConnectionId;
            try
            {
                await _commands.SendAsync(new LeaveQuizSessionCommand(connectionId));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "WS disconnect could not leave the sessions of connection {ConnectionId}", connectionId);
            }
            finally
            {
                await _commands.SendAsync(new DisconnectWebSocketCommand(connectionId));
            }
            await base.OnDisconnectedAsync(exception);
        }
    }
}
