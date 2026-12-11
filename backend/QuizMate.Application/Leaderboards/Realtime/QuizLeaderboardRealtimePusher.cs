using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Contracts.Leaderboards.Responses;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Leaderboards.Realtime
{
    internal sealed class QuizLeaderboardRealtimePusher : IQuizLeaderboardRealtimePusher
    {
        private readonly IWebSocketConnectionStore _webSocketConnectionStore;
        private readonly IWebSocketService _webSocketService;
        private readonly ILogger<QuizLeaderboardRealtimePusher> _logger;

        public QuizLeaderboardRealtimePusher(IWebSocketConnectionStore webSocketConnectionStore
            , IWebSocketService webSocketService
            , ILogger<QuizLeaderboardRealtimePusher> logger)
        {
            _webSocketConnectionStore = webSocketConnectionStore;
            _webSocketService = webSocketService;
            _logger = logger;
        }

        public async Task PushLeaderboardUpdatedAsync(int quizId
            , List<QuizLeaderboardEntryResponse> entries
            , int totalRankedUsers
            , CancellationToken cancellationToken = default)
        {
            try
            {
                var connectionIds = await _webSocketConnectionStore.ListSubscribedConnectionsAsync(
                    WebSocketEnum.ActionType.QuizLeaderboard
                    , WebSocketServiceExtensions.ToHubData(quizId)
                    , cancellationToken);
                if (connectionIds.Length == 0)
                {
                    return;
                }

                await _webSocketService.SendHubMessageAsync(connectionIds
                    , WebSocketEnum.ActionType.QuizLeaderboard
                    , WebSocketEnum.MessageContentType.QuizLeaderboardUpdated
                    , new QuizLeaderboardUpdatedMessage
                    {
                        QuizId = quizId,
                        Entries = entries,
                        TotalRankedUsers = totalRankedUsers,
                    }
                    , senderId: null
                    , cancellationToken);
            }
            catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
            {
                // The score update is already committed in PostgreSQL and Redis.
            }
            catch (Exception exception)
            {
                _logger.LogError(exception, "Could not push leaderboard update for quiz {QuizId}", quizId);
            }
        }
    }
}
