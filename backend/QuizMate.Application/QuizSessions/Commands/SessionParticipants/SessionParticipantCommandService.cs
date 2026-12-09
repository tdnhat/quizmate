using QuizMate.Application.Abstractions;
using QuizMate.Application.QuizSessions.Mappers;
using QuizMate.Contracts.QuizSession;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.QuizSessions.Commands.SessionParticipants
{
    internal sealed class SessionParticipantCommandService : ISessionParticipantCommandService
    {
        private readonly IQuizSessionRepository _sessions;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public SessionParticipantCommandService(IQuizSessionRepository sessions
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _sessions = sessions;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        public async Task<JoinSessionResult> JoinAsync(int sessionId, string connectionId, string? joinCode, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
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

            var joined = new ParticipantJoinedDto
            {
                UserId = userId,
                Username = _currentUser.UserName,
                Score = participant.Score,
                IsActive = participant.IsActive,
                JoinedAt = participant.JoinedAt,
            };
            // A late joiner gets the question being played
            var current = session.Status == QuizSession.Active ? session.CurrentQuestion : null;
            return new JoinSessionResult(joined, current == null ? null : LiveQuestionMapper.Map(current, session.CurrentQuestionIndex));
        }

        /// <summary>Marks the user's participant on this connection as having left, if there is one.</summary>
        public async Task<LeaveSessionResult?> LeaveAsync(string connectionId, CancellationToken cancellationToken)
        {
            if (!_currentUser.IsAuthenticated)
            {
                return null;
            }

            var participant = await _sessions.GetParticipantByConnectionAsync(_currentUser.Id, connectionId, cancellationToken);
            if (participant == null)
            {
                return null;
            }

            participant.Leave(Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return new LeaveSessionResult(participant.QuizSessionId,
                new ParticipantLeftDto { UserId = participant.UserId, Username = participant.User?.UserName, LeftAt = participant.LeftAt });
        }

        public async Task<SubmitAnswerResult> SubmitAnswerAsync(int sessionId, int questionId, int answerId, int? timeTaken, CancellationToken cancellationToken)
        {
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

            return new SubmitAnswerResult(
                new AnswerResultDto
                {
                    IsCorrect = answer.IsCorrect,
                    Points = sessionAnswer.PointsEarned,
                    BasePoints = answer.IsCorrect ? question.Points : 0,
                    TimeBonus = timeBonus,
                    TimeTaken = timeTaken,
                    NewScore = participant.Score,
                },
                new ScoreUpdateDto { UserId = userId, Score = participant.Score, LastPoints = sessionAnswer.PointsEarned, TimeTaken = timeTaken });
        }

        private static NotFoundException SessionNotFound() => new("Session not found");
    }
}
