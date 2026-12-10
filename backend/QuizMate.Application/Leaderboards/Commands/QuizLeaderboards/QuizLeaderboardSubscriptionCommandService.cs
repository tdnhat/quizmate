using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Application.Quizzes;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Leaderboards.Commands.QuizLeaderboards
{
    /// <summary>Manages realtime leaderboard subscriptions for an active WebSocket connection.</summary>
    internal sealed class QuizLeaderboardSubscriptionCommandService : IQuizLeaderboardSubscriptionCommandService
    {
        private readonly IQuizPermissionChecker _quizPermissions;
        private readonly ICurrentUser _currentUser;
        private readonly IWebSocketConnectionStore _connections;
        private readonly ILogger<QuizLeaderboardSubscriptionCommandService> _logger;

        public QuizLeaderboardSubscriptionCommandService(IQuizPermissionChecker quizPermissions
            , ICurrentUser currentUser
            , IWebSocketConnectionStore connections
            , ILogger<QuizLeaderboardSubscriptionCommandService> logger)
        {
            _quizPermissions = quizPermissions;
            _currentUser = currentUser;
            _connections = connections;
            _logger = logger;
        }

        public async Task SubscribeAsync(int quizId, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            var connectionId = _currentUser.WsConnectionId;
            if (string.IsNullOrEmpty(connectionId))
            {
                throw new BadRequestException("A realtime connection is required to subscribe to a leaderboard.");
            }

            await _quizPermissions.EnsureCanReadAsync(quizId, cancellationToken);

            if (!await _connections.IsOwnedByAsync(userId, connectionId, cancellationToken))
            {
                throw new BadRequestException("An active realtime connection for the current user is required to subscribe to a leaderboard.");
            }

            bool subscribed;
            try
            {
                subscribed = await _connections.TrySubscribeAsync(userId
                    , connectionId
                    , WebSocketEnum.ActionType.QuizLeaderboard
                    , WebSocketServiceExtensions.ToHubData(quizId)
                    , cancellationToken);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                _logger.LogWarning(exception, "Could not subscribe user {UserId} to quiz leaderboard {QuizId}", userId, quizId);
                throw new ConflictException("Could not subscribe to realtime updates. Retry subscribing.");
            }

            if (!subscribed)
            {
                throw new ConflictException("The realtime connection closed. Reconnect and retry subscribing.");
            }
        }

        public async Task UnsubscribeAsync(int quizId, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            var connectionId = _currentUser.WsConnectionId;
            if (string.IsNullOrEmpty(connectionId))
            {
                throw new BadRequestException("A realtime connection is required to unsubscribe from a leaderboard.");
            }

            if (!await _connections.IsOwnedByAsync(userId, connectionId, cancellationToken))
            {
                throw new BadRequestException("An active realtime connection for the current user is required to unsubscribe from a leaderboard.");
            }

            await _connections.TryUnsubscribeAsync(userId
                , connectionId
                , WebSocketEnum.ActionType.QuizLeaderboard
                , WebSocketServiceExtensions.ToHubData(quizId)
                , cancellationToken);
        }
    }
}
