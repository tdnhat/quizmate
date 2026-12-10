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
            const string action = "subscribe to";
            var userId = _currentUser.Id;
            var connectionId = RequireConnectionId(action);

            await _quizPermissions.EnsureCanReadAsync(quizId, cancellationToken);
            await EnsureConnectionOwnedAsync(userId, connectionId, action, cancellationToken);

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
            const string action = "unsubscribe from";
            var userId = _currentUser.Id;
            var connectionId = RequireConnectionId(action);

            await EnsureConnectionOwnedAsync(userId, connectionId, action, cancellationToken);

            await _connections.TryUnsubscribeAsync(userId
                , connectionId
                , WebSocketEnum.ActionType.QuizLeaderboard
                , WebSocketServiceExtensions.ToHubData(quizId)
                , cancellationToken);
        }

        private string RequireConnectionId(string action)
        {
            var connectionId = _currentUser.WsConnectionId;
            if (string.IsNullOrEmpty(connectionId))
            {
                throw new BadRequestException($"A realtime connection is required to {action} a leaderboard.");
            }

            return connectionId;
        }

        private async Task EnsureConnectionOwnedAsync(int userId
            , string connectionId
            , string action
            , CancellationToken cancellationToken)
        {
            if (!await _connections.IsOwnedByAsync(userId, connectionId, cancellationToken))
            {
                throw new BadRequestException($"An active realtime connection for the current user is required to {action} a leaderboard.");
            }
        }
    }
}
