using System.Globalization;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Application.QuizSessions.Mappers;
using QuizMate.Application.QuizSessions.Queries.QuizSessions;
using QuizMate.Contracts.QuizSessions.Responses;
using QuizMate.Contracts.Realtime.WebSockets;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Domain.Helpers;
using QuizMate.Domain.Realtime.WebSockets;
using QuizMate.Domain.QuizSessions.Repositories;

namespace QuizMate.Application.QuizSessions.Realtime
{
    /// <summary>
    /// Sends live session notifications after the session change commits.
    /// </summary>
    internal sealed class QuizSessionRealtimePusher : IQuizSessionRealtimePusher
    {
        // Session states the client shows; QuizSession.Status keeps only Waiting, Active and Completed.
        private const string ActiveState = "Active";
        private const string BetweenQuestionsState = "BetweenQuestions";
        private const string ShowingResultsState = "ShowingResults";
        private const string EndedState = "Ended";

        private readonly IWebSocketConnectionStore _connections;
        private readonly IWebSocketService _webSocketService;
        private readonly ILogger<QuizSessionRealtimePusher> _logger;
        private readonly IQuizSessionRepository _sessionRepository;
        private readonly IQuizSessionResultsReader _resultsReader;
        private readonly ICurrentUser _currentUser;

        public QuizSessionRealtimePusher(IWebSocketConnectionStore connections
            , IWebSocketService webSocketService
            , ILogger<QuizSessionRealtimePusher> logger
            , IQuizSessionRepository sessionRepository
            , IQuizSessionResultsReader resultsReader
            , ICurrentUser currentUser)
        {
            _connections = connections;
            _webSocketService = webSocketService;
            _logger = logger;
            _sessionRepository = sessionRepository;
            _resultsReader = resultsReader;
            _currentUser = currentUser;
        }

        public Task PushRealtimeWhenParticipantJoinedAsync(QuizSessionParticipant participant
            , string userName
            , CancellationToken cancellationToken = default)
            => PushRealtimeAsync(participant.QuizSessionId
                , () => new QuizSessionParticipantJoinedMessage
                {
                    UserId = participant.UserId,
                    Username = userName,
                    Score = participant.Score,
                    IsActive = participant.IsActive,
                    JoinedAt = participant.JoinedAt,
                }
                , WebSocketEnum.MessageContentType.QuizSessionParticipantJoined
                , cancellationToken);

        public Task PushRealtimeWhenParticipantLeftAsync(QuizSessionParticipant participant
            , CancellationToken cancellationToken = default)
            => PushRealtimeAsync(participant.QuizSessionId
                , () => new QuizSessionParticipantLeftMessage
                {
                    UserId = participant.UserId,
                    Username = participant.User?.UserName,
                    LeftAt = participant.LeftAt,
                }
                , WebSocketEnum.MessageContentType.QuizSessionParticipantLeft
                , cancellationToken);

        public Task PushRealtimeWhenStartedAsync(QuizSession session
            , CancellationToken cancellationToken = default) =>
            PushRealtimeAsync(session.Id
                , () => CreateState(session, ActiveState)
                , WebSocketEnum.MessageContentType.QuizSessionStarted
                , cancellationToken);

        public async Task PushRealtimeWhenQuestionStartedAsync(QuizSession session
            , bool completedPreviousQuestion
            , CancellationToken cancellationToken = default)
        {
            if (completedPreviousQuestion)
            {
                await PushRealtimeWhenQuestionCompletedAsync(session, cancellationToken);
            }

            await PushRealtimeAsync(session.Id
                , () => LiveQuestionMapper.Map(session.CurrentQuestion!, session.CurrentQuestionIndex)
                , WebSocketEnum.MessageContentType.QuizSessionQuestionStarted
                , cancellationToken);
        }

        public Task PushRealtimeWhenScoreUpdatedAsync(QuizSessionParticipant participant
            , QuizSessionAnswer answer
            , int? timeTaken
            , CancellationToken cancellationToken = default)
            => PushRealtimeAsync(participant.QuizSessionId
                , () => new QuizSessionScoreUpdatedMessage
                {
                    UserId = participant.UserId,
                    Score = participant.Score,
                    LastPoints = answer.PointsEarned,
                    TimeTaken = timeTaken,
                }
                , WebSocketEnum.MessageContentType.QuizSessionScoreUpdated
                , cancellationToken);

        public async Task PushRealtimeWhenCompletedAsync(QuizSession session
            , bool completedPreviousQuestion
            , CancellationToken cancellationToken = default)
        {
            if (completedPreviousQuestion)
            {
                await PushRealtimeWhenQuestionCompletedAsync(session, cancellationToken);
            }

            await SendAsync(session.Id
                , async () => await CreateCompletedAsync(session, ShowingResultsState, cancellationToken)
                , WebSocketEnum.MessageContentType.QuizSessionCompleted
                , cancellationToken);
        }

        public Task PushRealtimeWhenEndedAsync(QuizSession session
            , CancellationToken cancellationToken = default) =>
            SendAsync(session.Id
                , async () => await CreateCompletedAsync(session, EndedState, cancellationToken)
                , WebSocketEnum.MessageContentType.QuizSessionEnded
                , cancellationToken);

        private Task PushRealtimeWhenQuestionCompletedAsync(QuizSession session
            , CancellationToken cancellationToken) =>
            PushRealtimeAsync(session.Id
                , () => CreateState(session, BetweenQuestionsState)
                , WebSocketEnum.MessageContentType.QuizSessionQuestionCompleted
                , cancellationToken);

        private Task PushRealtimeAsync(int sessionId
            , Func<object> createPayload
            , WebSocketEnum.MessageContentType messageType
            , CancellationToken cancellationToken) =>
            SendAsync(sessionId, () => Task.FromResult(createPayload()), messageType, cancellationToken);

        private async Task SendAsync(int sessionId
            , Func<Task<object>> createPayloadAsync
            , WebSocketEnum.MessageContentType messageType
            , CancellationToken cancellationToken)
        {
            try
            {
                var userIds = await GetSessionUserIdsAsync(sessionId, cancellationToken);
                var connectionIds = await _connections.ListSubscribedConnectionsAsync(userIds
                    , WebSocketEnum.ActionType.QuizSession, GetHubData(sessionId), cancellationToken);
                if (connectionIds.Length == 0)
                {
                    return;
                }

                var message = new WebSocketMessage<WebSocketMessageData<object>>
                {
                    Action = WebSocketEnum.ActionType.QuizSession.ToValue(),
                    Data = new WebSocketMessageData<object>
                    {
                        SenderId = _currentUser.WsConnectionId,
                        MessageContentType = messageType,
                        Message = await createPayloadAsync(),
                    },
                };

                await _webSocketService.SendAsync(connectionIds, message, cancellationToken);
            }
            catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
            {
                // The session change is already committed.
            }
            catch (Exception exception)
            {
                _logger.LogError(exception, "Could not send realtime message {MessageType} for quiz session {SessionId}", messageType, sessionId);
            }
        }

        /// <summary>The host and the active participants of the session.</summary>
        private async Task<List<int>> GetSessionUserIdsAsync(int sessionId, CancellationToken cancellationToken)
        {
            var session = await _sessionRepository.GetQuery()
                .AsNoTracking()
                .Where(s => s.Id == sessionId)
                .Select(s => new
                {
                    s.HostId,
                    ParticipantIds = s.Participants.Where(p => p.IsActive).Select(p => p.UserId).ToList(),
                })
                .FirstOrDefaultAsync(cancellationToken);
            if (session == null)
            {
                return new List<int>();
            }

            return session.ParticipantIds.Append(session.HostId).Distinct().ToList();
        }

        private async Task<QuizSessionCompletedMessage> CreateCompletedAsync(QuizSession session
            , string state
            , CancellationToken cancellationToken) => new()
        {
            SessionId = session.Id,
            State = state,
            QuizTitle = session.Quiz.Title,
            Results = await _resultsReader.GetAsync(session.Id, cancellationToken),
        };

        private static QuizSessionStateMessage CreateState(QuizSession session, string state) => new()
        {
            SessionId = session.Id,
            State = state,
            QuizTitle = session.Quiz.Title,
        };

        /// <summary>The hub data a connection subscribes with to receive a session's messages.</summary>
        internal static string GetHubData(int sessionId) => sessionId.ToString(CultureInfo.InvariantCulture);
    }
}
