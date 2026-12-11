using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Quizzes.Realtime
{
    internal sealed class QuizPublishRealtimePusher : IQuizPublishRealtimePusher
    {
        private readonly IWebSocketConnectionStore _webSocketConnectionStore;
        private readonly IWebSocketService _webSocketService;
        private readonly ILogger<QuizPublishRealtimePusher> _logger;

        public QuizPublishRealtimePusher(IWebSocketConnectionStore webSocketConnectionStore
            , IWebSocketService webSocketService
            , ILogger<QuizPublishRealtimePusher> logger)
        {
            _webSocketConnectionStore = webSocketConnectionStore;
            _webSocketService = webSocketService;
            _logger = logger;
        }

        public async Task PushOutcomeAsync(int userId
            , string? connectionId
            , QuizPublishResponse outcome
            , CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrEmpty(connectionId))
            {
                return;
            }

            try
            {
                // The connection may have closed or been reused since the request; the status endpoint covers that.
                if (!await _webSocketConnectionStore.IsOwnedByAsync(userId, connectionId, cancellationToken))
                {
                    return;
                }

                var messageType = outcome.Status == nameof(QuizPublishStatus.Succeeded)
                    ? WebSocketEnum.MessageContentType.QuizPublishSucceeded
                    : WebSocketEnum.MessageContentType.QuizPublishFailed;
                await _webSocketService.SendHubMessageAsync([connectionId]
                    , WebSocketEnum.ActionType.QuizPublish
                    , messageType
                    , outcome
                    , senderId: connectionId
                    , cancellationToken);
            }
            catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
            {
                // The outcome is already committed and readable from the status endpoint.
            }
            catch (Exception exception)
            {
                _logger.LogError(exception, "Could not push publish outcome {TrackingId} for quiz {QuizId}"
                    , outcome.TrackingId
                    , outcome.QuizId);
            }
        }
    }
}
