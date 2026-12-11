using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Application.QuizSessions.Mappers;
using QuizMate.Contracts.QuizSessions.Responses;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Domain.QuizSessions.Repositories;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.QuizSessions.Realtime
{
    internal sealed class QuizSessionRealtimePusher : IQuizSessionRealtimePusher
    {
        private readonly IWebSocketConnectionStore _webSocketConnectionStore;
        private readonly IWebSocketService _webSocketService;
        private readonly ILogger<QuizSessionRealtimePusher> _logger;
        private readonly IQuizSessionRepository _quizSessionRepo;
        private readonly IQuizSessionResultsProvider _quizSessionResultsProvider;
        private readonly ICurrentUser _currentUser;

        public QuizSessionRealtimePusher(IWebSocketConnectionStore webSocketConnectionStore
            , IWebSocketService webSocketService
            , ILogger<QuizSessionRealtimePusher> logger
            , IQuizSessionRepository quizSessionRepo
            , IQuizSessionResultsProvider quizSessionResultsProvider
            , ICurrentUser currentUser)
        {
            _webSocketConnectionStore = webSocketConnectionStore;
            _webSocketService = webSocketService;
            _logger = logger;
            _quizSessionRepo = quizSessionRepo;
            _quizSessionResultsProvider = quizSessionResultsProvider;
            _currentUser = currentUser;
        }

        public Task PushRealtimeWhenParticipantJoinedAsync(QuizSessionParticipant participant
            , string userName
            , CancellationToken cancellationToken = default)
            => PushRealtimeAsync(participant.QuizSessionId
                , () => new QuizSessionParticipantJoinedMessage
                {
                    ParticipantId = participant.Id,
                    UserId = participant.DisplayUserId,
                    Username = userName,
                    Score = participant.Score,
                    IsActive = participant.IsActive,
                    IsGuest = participant.IsGuest,
                    JoinedAt = participant.JoinedAt,
                }
                , WebSocketEnum.MessageContentType.QuizSessionParticipantJoined
                , cancellationToken);

        public Task PushRealtimeWhenParticipantLeftAsync(QuizSessionParticipant participant
            , CancellationToken cancellationToken = default)
            => PushRealtimeAsync(participant.QuizSessionId
                , () => new QuizSessionParticipantLeftMessage
                {
                    ParticipantId = participant.Id,
                    UserId = participant.DisplayUserId,
                    Username = participant.DisplayName,
                    IsGuest = participant.IsGuest,
                    LeftAt = participant.LeftAt,
                }
                , WebSocketEnum.MessageContentType.QuizSessionParticipantLeft
                , cancellationToken);

        public Task PushRealtimeWhenStartedAsync(QuizSession session
            , CancellationToken cancellationToken = default) =>
            PushRealtimeAsync(session.Id
                , () => CreateState(session, LiveSessionState.Active)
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
                , () => LiveQuestionMapper.Map(session.CurrentQuestion!, session.CurrentQuestionIndex, session.Id)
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
                    ParticipantId = participant.Id,
                    UserId = participant.DisplayUserId,
                    Score = participant.Score,
                    LastPoints = answer.EarnedPoints,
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
                , async () => await CreateCompletedAsync(session, LiveSessionState.ShowingResults, cancellationToken)
                , WebSocketEnum.MessageContentType.QuizSessionCompleted
                , cancellationToken);
        }

        public Task PushRealtimeWhenEndedAsync(QuizSession session
            , CancellationToken cancellationToken = default) =>
            SendAsync(session.Id
                , async () => await CreateCompletedAsync(session, LiveSessionState.Ended, cancellationToken)
                , WebSocketEnum.MessageContentType.QuizSessionEnded
                , cancellationToken);

        private Task PushRealtimeWhenQuestionCompletedAsync(QuizSession session
            , CancellationToken cancellationToken) =>
            PushRealtimeAsync(session.Id
                , () => CreateState(session, LiveSessionState.BetweenQuestions)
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
                var ownerKeys = await GetSessionOwnerKeysAsync(sessionId, cancellationToken);
                var connectionIds = await _webSocketConnectionStore.ListSubscribedConnectionsAsync(ownerKeys
                    , WebSocketEnum.ActionType.QuizSession
                    , WebSocketServiceExtensions.ToHubData(sessionId)
                    , cancellationToken);
                if (connectionIds.Length == 0)
                {
                    return;
                }

                var payload = await createPayloadAsync();
                await _webSocketService.SendHubMessageAsync(connectionIds
                    , WebSocketEnum.ActionType.QuizSession
                    , messageType
                    , payload
                    , _currentUser.WsConnectionId
                    , cancellationToken);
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

        private async Task<List<string>> GetSessionOwnerKeysAsync(int sessionId, CancellationToken cancellationToken)
        {
            var session = await _quizSessionRepo.GetQuery()
                .AsNoTracking()
                .Where(session => session.Id == sessionId)
                .Select(session => new
                {
                    session.HostId,
                    Participants = session.Participants
                        .Where(participant => participant.IsActive)
                        .Select(participant => new { participant.UserId, participant.GuestId })
                        .ToList(),
                })
                .FirstOrDefaultAsync(cancellationToken);
            if (session == null)
            {
                return [];
            }

            var ownerKeys = new List<string>(session.Participants.Count + 1)
            {
                WebSocketOwnerKey.ForUser(session.HostId),
            };
            foreach (var participant in session.Participants)
            {
                if (participant.UserId.HasValue)
                {
                    ownerKeys.Add(WebSocketOwnerKey.ForUser(participant.UserId.Value));
                }
                else if (participant.GuestId.HasValue)
                {
                    ownerKeys.Add(WebSocketOwnerKey.ForGuest(participant.GuestId.Value));
                }
            }

            return ownerKeys.Distinct(StringComparer.Ordinal).ToList();
        }

        private async Task<QuizSessionCompletedMessage> CreateCompletedAsync(QuizSession session
            , LiveSessionState state
            , CancellationToken cancellationToken) => new()
        {
            SessionId = session.Id,
            State = state.ToString(),
            QuizTitle = session.Publication.Title,
            Results = await _quizSessionResultsProvider.GetAsync(session.Id, cancellationToken),
        };

        private static QuizSessionStateMessage CreateState(QuizSession session, LiveSessionState state) => new()
        {
            SessionId = session.Id,
            State = state.ToString(),
            QuizTitle = session.Publication.Title,
        };
    }
}
