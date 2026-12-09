using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Contracts.Realtime.WebSockets;
using QuizMate.Domain.Helpers;
using QuizMate.Domain.QuizSessions.DomainEvents;
using QuizMate.Domain.Realtime.WebSockets;

namespace QuizMate.Application.DomainEventHandlers
{
    /// <summary>
    /// Sends a <see cref="QuizSessionRealtimeDomainEvent"/> to its users' connections. The change it reports is
    /// already saved, so a failure is logged and never thrown.
    /// </summary>
    internal sealed class QuizSessionRealtimeDomainEventHandler : IDomainEventHandler<QuizSessionRealtimeDomainEvent>
    {
        private readonly ILogger<QuizSessionRealtimeDomainEventHandler> _logger;
        private readonly IWebSocketConnectionQueryService _wsConnectionQueryService;
        private readonly IWebSocketService _wsService;

        public QuizSessionRealtimeDomainEventHandler(ILogger<QuizSessionRealtimeDomainEventHandler> logger
            , IWebSocketConnectionQueryService wsConnectionQueryService
            , IWebSocketService wsService)
        {
            _logger = logger;
            _wsConnectionQueryService = wsConnectionQueryService;
            _wsService = wsService;
        }

        public async Task HandleAsync(QuizSessionRealtimeDomainEvent domainEvent, CancellationToken cancellationToken)
        {
            try
            {
                var userIds = domainEvent.UserIds.Distinct().ToList();
                var connectionIds = domainEvent.HubType.HasValue
                    ? await _wsConnectionQueryService.GetListAsync(userIds, domainEvent.HubType.Value, domainEvent.HubData)
                    : await _wsConnectionQueryService.GetListAsync(userIds);

                var message = new WebSocketMessage<WebSocketMessageData<object>>
                {
                    Action = WebSocketEnum.ActionType.QuizSession.ToValue(),
                    Data = new WebSocketMessageData<object>
                    {
                        MessageContentType = domainEvent.MessageType,
                        Message = domainEvent.Data,
                        SenderId = domainEvent.WsConnectionId,
                    },
                };

                await _wsService.SendAsync(connectionIds, message, cancellationToken);
            }
            catch (Exception exception)
            {
                _logger.LogError(exception
                    , "An exception occurred when processing domain event {HandlerName}"
                    , nameof(QuizSessionRealtimeDomainEventHandler));
            }
        }
    }
}
