using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Application.QuizSessions.Realtime;
using QuizMate.Application.QuizSessions.Mappers;
using QuizMate.Contracts.QuizSession;
using QuizMate.Contracts.QuizSessions.Requests;
using QuizMate.Contracts.QuizSessions.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Realtime.WebSockets;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.QuizSessions.Commands.SessionParticipants
{
    internal sealed class SessionParticipantCommandService : ISessionParticipantCommandService
    {
        private readonly ILogger<SessionParticipantCommandService> _logger;
        private readonly IQuizSessionRepository _sessions;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;
        private readonly IWebSocketConnectionStoreService _wsConnectionStoreService;
        private readonly IQuizSessionRealtimePusher _quizSessionRealtimePusher;

        public SessionParticipantCommandService(IQuizSessionRepository sessions
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider
            , IWebSocketConnectionStoreService wsConnectionStoreService
            , IQuizSessionRealtimePusher quizSessionRealtimePusher
            , ILogger<SessionParticipantCommandService> logger)
        {
            _logger = logger;
            _sessions = sessions;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
            _wsConnectionStoreService = wsConnectionStoreService;
            _quizSessionRealtimePusher = quizSessionRealtimePusher;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        public async Task<JoinQuizSessionResponse> JoinAsync(int sessionId, string? joinCode, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            var connectionId = _currentUser.WsConnectionId;
            if (string.IsNullOrEmpty(connectionId))
            {
                throw new BadRequestException("A realtime connection is required to join a session");
            }

            var session = await _sessions.GetLiveAsync(sessionId, cancellationToken) ?? throw SessionNotFound();
            var participant = await _sessions.GetParticipantAsync(sessionId, userId, cancellationToken);
            var needsInvitation = !session.Quiz.IsPublic && !session.IsHost(userId) && participant == null;
            if (joinCode != session.JoinCode && (needsInvitation || joinCode != null))
            {
                throw SessionNotFound();
            }

            if (!session.IsJoinable)
            {
                throw new ConflictException("Cannot join this session");
            }

            if (!await _wsConnectionStoreService.IsOwnedByAsync(userId, connectionId, cancellationToken))
            {
                throw new BadRequestException("An active realtime connection for the current user is required to join a session");
            }

            if (participant == null)
            {
                participant = QuizSessionParticipant.Join(sessionId, userId, connectionId, Now);
                _sessions.AddParticipant(participant);
            }
            else
            {
                participant.Rejoin(connectionId, Now);
            }
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            bool subscribed;
            try
            {
                subscribed = await _wsConnectionStoreService.TrySubscribeAsync(userId, connectionId
                    , WebSocketEnum.ActionType.QuizSession, QuizSessionRealtimePusher.GetHubData(sessionId), cancellationToken);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                _logger.LogWarning(exception, "Could not subscribe user {UserId} after joining quiz session {SessionId}", userId, sessionId);
                throw new ConflictException("Could not subscribe to realtime updates. Retry joining the session.");
            }

            if (!subscribed)
            {
                throw new ConflictException("The realtime connection closed. Reconnect and retry joining the session.");
            }

            await _quizSessionRealtimePusher.PushRealtimeWhenParticipantJoinedAsync(participant, _currentUser.UserName, cancellationToken);

            // A late joiner gets the question being played
            var current = session.Status == QuizSession.Active ? session.CurrentQuestion : null;
            return new JoinQuizSessionResponse
            {
                Participant = new ParticipantJoinedDto
                {
                    UserId = userId,
                    Username = _currentUser.UserName,
                    Score = participant.Score,
                    IsActive = participant.IsActive,
                    JoinedAt = participant.JoinedAt,
                },
                CurrentQuestion = current == null ? null : LiveQuestionMapper.Map(current, session.CurrentQuestionIndex),
            };
        }

        /// <summary>Marks the user's participant on this connection as having left, if there is one.</summary>
        public async Task LeaveAsync(string connectionId, CancellationToken cancellationToken)
        {
            if (!_currentUser.IsAuthenticated)
            {
                return;
            }

            var participant = await _sessions.GetParticipantByConnectionAsync(_currentUser.Id, connectionId, cancellationToken);
            if (participant == null)
            {
                return;
            }

            participant.Leave(Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            await _quizSessionRealtimePusher.PushRealtimeWhenParticipantLeftAsync(participant, cancellationToken);
        }

        public async Task<AnswerResultDto> SubmitAnswerAsync(int sessionId, SubmitQuizSessionAnswerRequest request, CancellationToken cancellationToken)
        {
            var (questionId, answerId, timeTaken) = (request.QuestionId, request.AnswerId, request.TimeTaken);
            var userId = _currentUser.Id;
            var session = await _sessions.GetLiveAsync(sessionId, cancellationToken) ?? throw SessionNotFound();
            session.EnsureActive();

            var participant = await _sessions.GetParticipantAsync(sessionId, userId, cancellationToken)
                ?? throw new ForbiddenException("Not a participant in this session");

            var question = session.CurrentQuestion;
            if (question == null || question.Id != questionId)
            {
                throw new BadRequestException("Invalid question");
            }
            var answer = question.Answers.FirstOrDefault(a => a.Id == answerId)
                ?? throw new BadRequestException("Invalid answer");

            var (sessionAnswer, timeBonus) = participant.AnswerQuestion(question, answer, timeTaken, Now);
            _sessions.AddAnswer(sessionAnswer);
            try
            {
                await _unitOfWork.SaveChangesAsync(cancellationToken);
            }
            catch (ConflictException)
            {
                throw new ConflictException("You have already answered this question");
            }

            await _quizSessionRealtimePusher.PushRealtimeWhenScoreUpdatedAsync(participant, sessionAnswer, timeTaken, cancellationToken);

            return new AnswerResultDto
            {
                IsCorrect = answer.IsCorrect,
                Points = sessionAnswer.PointsEarned,
                BasePoints = answer.IsCorrect ? question.Points : 0,
                TimeBonus = timeBonus,
                TimeTaken = timeTaken,
                NewScore = participant.Score,
            };
        }

        private static NotFoundException SessionNotFound() => new("Session not found");
    }
}
