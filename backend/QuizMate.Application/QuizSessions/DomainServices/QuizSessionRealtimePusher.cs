using System.Globalization;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.QuizSessions.Mappers;
using QuizMate.Application.QuizSessions.Queries.QuizSessions;
using QuizMate.Contracts.QuizSession;
using QuizMate.Contracts.QuizSessions.Responses;
using QuizMate.Domain.Entities;
using QuizMate.Domain.QuizSessions.DomainEvents;
using QuizMate.Domain.QuizSessions.DomainServices;
using QuizMate.Domain.Realtime.WebSockets;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.QuizSessions.DomainServices
{
    /// <summary>
    /// Builds each live session message and publishes it as a <see cref="QuizSessionRealtimeDomainEvent"/> for the
    /// host and active participants, narrowed to their connections subscribed to the session's hub.
    /// </summary>
    internal sealed class QuizSessionRealtimePusher : IQuizSessionRealtimePusher
    {
        // Session states the client shows; QuizSession.Status keeps only Waiting, Active and Completed.
        private const string ActiveState = "Active";
        private const string BetweenQuestionsState = "BetweenQuestions";
        private const string ShowingResultsState = "ShowingResults";
        private const string EndedState = "Ended";

        private readonly IDomainEventDispatcher _domainEventDispatcher;
        private readonly IQuizSessionRepository _sessionRepository;
        private readonly IQuizSessionResultsReader _resultsReader;
        private readonly ICurrentUser _currentUser;

        public QuizSessionRealtimePusher(IDomainEventDispatcher domainEventDispatcher
            , IQuizSessionRepository sessionRepository
            , IQuizSessionResultsReader resultsReader
            , ICurrentUser currentUser)
        {
            _domainEventDispatcher = domainEventDispatcher;
            _sessionRepository = sessionRepository;
            _resultsReader = resultsReader;
            _currentUser = currentUser;
        }

        public Task PushRealtimeWhenParticipantJoinedAsync(QuizSessionParticipant participant
            , string userName
            , CancellationToken cancellationToken = default)
        {
            var data = new ParticipantJoinedDto
            {
                UserId = participant.UserId,
                Username = userName,
                Score = participant.Score,
                IsActive = participant.IsActive,
                JoinedAt = participant.JoinedAt,
            };

            return PushRealtimeAsync(participant.QuizSessionId
                , data
                , WebSocketEnum.MessageContentType.QuizSessionParticipantJoined
                , cancellationToken);
        }

        public Task PushRealtimeWhenParticipantLeftAsync(QuizSessionParticipant participant
            , CancellationToken cancellationToken = default)
        {
            var data = new ParticipantLeftDto
            {
                UserId = participant.UserId,
                Username = participant.User?.UserName,
                LeftAt = participant.LeftAt,
            };

            return PushRealtimeAsync(participant.QuizSessionId
                , data
                , WebSocketEnum.MessageContentType.QuizSessionParticipantLeft
                , cancellationToken);
        }

        public Task PushRealtimeWhenStartedAsync(QuizSession session
            , CancellationToken cancellationToken = default) =>
            PushRealtimeAsync(session.Id
                , CreateState(session, ActiveState)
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
                , LiveQuestionMapper.Map(session.CurrentQuestion!, session.CurrentQuestionIndex)
                , WebSocketEnum.MessageContentType.QuizSessionQuestionStarted
                , cancellationToken);
        }

        public Task PushRealtimeWhenScoreUpdatedAsync(QuizSessionParticipant participant
            , QuizSessionAnswer answer
            , int? timeTaken
            , CancellationToken cancellationToken = default)
        {
            var data = new ScoreUpdateDto
            {
                UserId = participant.UserId,
                Score = participant.Score,
                LastPoints = answer.PointsEarned,
                TimeTaken = timeTaken,
            };

            return PushRealtimeAsync(participant.QuizSessionId
                , data
                , WebSocketEnum.MessageContentType.QuizSessionScoreUpdated
                , cancellationToken);
        }

        public async Task PushRealtimeWhenCompletedAsync(QuizSession session
            , bool completedPreviousQuestion
            , CancellationToken cancellationToken = default)
        {
            if (completedPreviousQuestion)
            {
                await PushRealtimeWhenQuestionCompletedAsync(session, cancellationToken);
            }

            await PushRealtimeAsync(session.Id
                , await CreateCompletedAsync(session, ShowingResultsState, cancellationToken)
                , WebSocketEnum.MessageContentType.QuizSessionCompleted
                , cancellationToken);
        }

        public async Task PushRealtimeWhenEndedAsync(QuizSession session
            , CancellationToken cancellationToken = default) =>
            await PushRealtimeAsync(session.Id
                , await CreateCompletedAsync(session, EndedState, cancellationToken)
                , WebSocketEnum.MessageContentType.QuizSessionEnded
                , cancellationToken);

        private Task PushRealtimeWhenQuestionCompletedAsync(QuizSession session
            , CancellationToken cancellationToken) =>
            PushRealtimeAsync(session.Id
                , CreateState(session, BetweenQuestionsState)
                , WebSocketEnum.MessageContentType.QuizSessionQuestionCompleted
                , cancellationToken);

        private async Task PushRealtimeAsync(int sessionId
            , object data
            , WebSocketEnum.MessageContentType messageType
            , CancellationToken cancellationToken)
        {
            var userIds = await GetSessionUserIdsAsync(sessionId, cancellationToken);
            if (userIds.Count == 0)
            {
                return;
            }

            await _domainEventDispatcher.DispatchAsync(new QuizSessionRealtimeDomainEvent(data
                , messageType
                , userIds
                , _currentUser.WsConnectionId
                , WebSocketEnum.ActionType.QuizSession
                , GetHubData(sessionId)), cancellationToken);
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

        private async Task<QuizSessionCompletedDto> CreateCompletedAsync(QuizSession session
            , string state
            , CancellationToken cancellationToken) => new()
        {
            SessionId = session.Id,
            State = state,
            QuizTitle = session.Quiz.Title,
            Results = await _resultsReader.GetAsync(session.Id, cancellationToken),
        };

        private static QuizSessionStateDto CreateState(QuizSession session, string state) => new()
        {
            SessionId = session.Id,
            State = state,
            QuizTitle = session.Quiz.Title,
        };

        /// <summary>The hub data a connection subscribes with to receive a session's messages.</summary>
        internal static string GetHubData(int sessionId) => sessionId.ToString(CultureInfo.InvariantCulture);
    }
}
