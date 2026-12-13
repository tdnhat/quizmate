using System.Data;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Application.Analytics.Jobs;
using QuizMate.Application.Classrooms;
using QuizMate.Application.Quizzes;
using QuizMate.Application.QuizSessions.Mappers;
using QuizMate.Application.QuizSessions.Realtime;
using QuizMate.Contracts.QuizSessions.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Domain.QuizSessions.Repositories;

namespace QuizMate.Application.QuizSessions.Commands.QuizSessions
{
    internal sealed class QuizSessionCommandService : IQuizSessionCommandService
    {
        private readonly IQuizSessionRepository _quizSessionRepo;
        private readonly IQuizPermissionChecker _quizPermissionChecker;
        private readonly IClassroomPermissionChecker _classroomPermissionChecker;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;
        private readonly IQuizSessionRealtimePusher _quizSessionRealtimePusher;
        private readonly IWebSocketConnectionStore _webSocketConnectionStore;
        private readonly ILogger<QuizSessionCommandService> _logger;
        private readonly IBackgroundJobManager? _backgroundJobManager;

        public QuizSessionCommandService(IQuizSessionRepository quizSessionRepo
            , IQuizPermissionChecker quizPermissionChecker
            , IClassroomPermissionChecker classroomPermissionChecker
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider
            , IQuizSessionRealtimePusher quizSessionRealtimePusher
            , IWebSocketConnectionStore webSocketConnectionStore
            , ILogger<QuizSessionCommandService> logger
            , IBackgroundJobManager? backgroundJobManager = null)
        {
            _quizSessionRepo = quizSessionRepo;
            _quizPermissionChecker = quizPermissionChecker;
            _classroomPermissionChecker = classroomPermissionChecker;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
            _quizSessionRealtimePusher = quizSessionRealtimePusher;
            _webSocketConnectionStore = webSocketConnectionStore;
            _logger = logger;
            _backgroundJobManager = backgroundJobManager;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        public async Task<int> CreateAsync(int quizId, int? classroomId, CancellationToken cancellationToken)
        {
            var hostId = _currentUser.Id;
            if (classroomId.HasValue)
            {
                await _classroomPermissionChecker.EnsureCanManageAsync(classroomId.Value, cancellationToken);
            }

            return await _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                var quiz = await _quizPermissionChecker.GetReadableQuery()
                        .Where(candidate => candidate.Id == quizId)
                        .Select(candidate => new { candidate.Status, candidate.PublishedId })
                        .FirstOrDefaultAsync(token)
                    ?? throw new NotFoundException("Quiz not found.");
                if (quiz.Status != QuizStatus.Published || quiz.PublishedId is not int version)
                {
                    throw new BadRequestException("Only published quizzes can be hosted in a live session.");
                }

                var session = QuizSession.Create(quizId, version, hostId, classroomId);
                _quizSessionRepo.Add(session);
                await _unitOfWork.SaveChangesAsync(token);
                return session.Id;
            }, IsolationLevel.Serializable, cancellationToken: cancellationToken);
        }

        public async Task EndAsync(int id, CancellationToken cancellationToken)
        {
            var session = await _quizSessionRepo.GetAsync(session => session.Id == id, cancellationToken) ?? throw new NotFoundException("Session not found");
            session.Close(_currentUser.Id, Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        public async Task StartAsync(int sessionId, CancellationToken cancellationToken)
        {
            var session = await _quizSessionRepo.FindWithPublicationAsync(sessionId, cancellationToken) ?? throw new NotFoundException("Session not found");
            session.Start(_currentUser.Id, Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            await _quizSessionRealtimePusher.PushRealtimeWhenStartedAsync(session, cancellationToken);
        }

        public async Task NextQuestionAsync(int sessionId, CancellationToken cancellationToken)
        {
            var session = await _quizSessionRepo.FindLiveAsync(sessionId, cancellationToken) ?? throw new NotFoundException("Session not found");
            var hadQuestion = session.CurrentQuestionIndex >= 0;
            var hasNext = session.AdvanceQuestion(_currentUser.Id, Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            if (hasNext)
            {
                await _quizSessionRealtimePusher.PushRealtimeWhenQuestionStartedAsync(session, hadQuestion, cancellationToken);
            }
            else
            {
                _backgroundJobManager?.Enqueue<UpdateStudentAnalyticsFromSessionJob>(
                    job => job.ExecuteAsync(sessionId, CancellationToken.None));
                await _quizSessionRealtimePusher.PushRealtimeWhenCompletedAsync(session, hadQuestion, cancellationToken);
            }
        }

        public async Task EndLiveAsync(int sessionId, CancellationToken cancellationToken)
        {
            var session = await _quizSessionRepo.FindWithPublicationAsync(sessionId, cancellationToken) ?? throw new NotFoundException("Session not found");
            session.End(_currentUser.Id, Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            _backgroundJobManager?.Enqueue<UpdateStudentAnalyticsFromSessionJob>(
                job => job.ExecuteAsync(sessionId, CancellationToken.None));
            await _quizSessionRealtimePusher.PushRealtimeWhenEndedAsync(session, cancellationToken);
        }

        // The host controls the session but is not a participant, so it subscribes without joining.
        public async Task<SubscribeQuizSessionHostResponse> SubscribeHostAsync(int sessionId, CancellationToken cancellationToken)
        {
            var connectionId = _currentUser.WsConnectionId;
            if (string.IsNullOrEmpty(connectionId))
            {
                throw new BadRequestException("A realtime connection is required to host a session.");
            }

            var hostId = _currentUser.Id;
            var session = await _quizSessionRepo.FindLiveAsync(sessionId, cancellationToken) ?? throw new NotFoundException("Session not found");
            if (!session.IsHost(hostId))
            {
                throw new ForbiddenException("Only the host can follow this session.");
            }

            bool subscribed;
            try
            {
                subscribed = await _webSocketConnectionStore.TrySubscribeAsync(hostId
                    , connectionId
                    , WebSocketEnum.ActionType.QuizSession
                    , WebSocketServiceExtensions.ToHubData(sessionId)
                    , cancellationToken);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                _logger.LogWarning(exception, "Could not subscribe host {HostId} to quiz session {SessionId}", hostId, sessionId);
                throw new ConflictException("Could not subscribe to realtime updates. Retry opening the session.");
            }

            if (!subscribed)
            {
                throw new ConflictException("The realtime connection closed. Reconnect and retry opening the session.");
            }

            var current = session.Status == QuizSessionStatus.Active ? session.CurrentQuestion : null;
            return new SubscribeQuizSessionHostResponse
            {
                CurrentQuestion = current == null ? null : LiveQuestionMapper.Map(current, session.CurrentQuestionIndex, session.Id, session.GetRemainingAnswerSeconds(current, Now)),
            };
        }
    }
}
