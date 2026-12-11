using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Application.Quizzes;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Leaderboards.Commands.QuizLeaderboards
{
    internal sealed class QuizLeaderboardSubscriptionCommandService : IQuizLeaderboardSubscriptionCommandService
    {
        private readonly IQuizPermissionChecker _quizPermissionChecker;
        private readonly ICurrentUser _currentUser;
        private readonly IWebSocketConnectionStore _webSocketConnectionStore;
        private readonly ILogger<QuizLeaderboardSubscriptionCommandService> _logger;

        public QuizLeaderboardSubscriptionCommandService(IQuizPermissionChecker quizPermissionChecker
            , ICurrentUser currentUser
            , IWebSocketConnectionStore webSocketConnectionStore
            , ILogger<QuizLeaderboardSubscriptionCommandService> logger)
        {
            _quizPermissionChecker = quizPermissionChecker;
            _currentUser = currentUser;
            _webSocketConnectionStore = webSocketConnectionStore;
            _logger = logger;
        }

        public async Task SubscribeAsync(int quizId, CancellationToken cancellationToken)
        {
            const string action = "subscribe to";
            var userId = _currentUser.Id;
            var connectionId = RequireConnectionId(action);

            await _quizPermissionChecker.EnsureCanReadAsync(quizId, cancellationToken);
            await EnsureConnectionOwnedAsync(userId, connectionId, action, cancellationToken);

            bool subscribed;
            try
            {
                subscribed = await _webSocketConnectionStore.TrySubscribeAsync(userId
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

            await _webSocketConnectionStore.TryUnsubscribeAsync(userId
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
            if (!await _webSocketConnectionStore.IsOwnedByAsync(userId, connectionId, cancellationToken))
            {
                throw new BadRequestException($"An active realtime connection for the current user is required to {action} a leaderboard.");
            }
        }
    }
}
