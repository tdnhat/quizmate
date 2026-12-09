using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuizSessions.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Application.QuizSessions.Realtime;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.QuizSessions.Repositories;

namespace QuizMate.Application.QuizSessions.Commands.QuizSessions
{
    /// <summary>
    /// Host controls. Each live control saves, then pushes the change to the session through
    /// <see cref="IQuizSessionRealtimePusher"/>.
    /// </summary>
    internal sealed class QuizSessionCommandService : IQuizSessionCommandService
    {
        private readonly IQuizSessionRepository _sessions;
        private readonly IQuizRepository _quizzes;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;
        private readonly IQuizSessionRealtimePusher _quizSessionRealtimePusher;

        public QuizSessionCommandService(IQuizSessionRepository sessions
            , IQuizRepository quizzes
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider
            , IQuizSessionRealtimePusher quizSessionRealtimePusher)
        {
            _sessions = sessions;
            _quizzes = quizzes;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
            _quizSessionRealtimePusher = quizSessionRealtimePusher;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        public async Task<CreateQuizSessionResponse> CreateAsync(int quizId, CancellationToken cancellationToken)
        {
            var hostId = _currentUser.Id;
            int? viewerId = _currentUser.IsAuthenticated ? hostId : null;
            var isAdmin = _currentUser.IsAdmin;
            var quizIsReadable = await _quizzes.GetQuery(quiz =>
                    quiz.Id == quizId && (quiz.IsPublic || quiz.AppUserId == viewerId || isAdmin))
                .AnyAsync(cancellationToken);
            if (!quizIsReadable)
            {
                throw NotFoundException.For(nameof(Quiz), quizId);
            }

            var session = QuizSession.Create(quizId, hostId);
            _sessions.Add(session);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return await _sessions.GetQuery(candidate => candidate.Id == session.Id)
                .AsNoTracking()
                .Select(CreateQuizSessionResponse.GetSelection(_currentUser.UserName))
                .FirstOrDefaultAsync(cancellationToken) ?? throw SessionNotFound();
        }

        /// <summary>Ends the session from the REST API (host only). Ending a completed session again is allowed.</summary>
        public async Task EndAsync(int id, CancellationToken cancellationToken)
        {
            var session = await _sessions.GetAsync(s => s.Id == id, cancellationToken) ?? throw SessionNotFound();
            if (!session.IsHost(_currentUser.Id))
            {
                throw new ForbiddenException("Only the host can end the session");
            }
            session.Complete(Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        public async Task StartAsync(int sessionId, CancellationToken cancellationToken)
        {
            var session = await _sessions.GetLiveAsync(sessionId, cancellationToken) ?? throw SessionNotFound();
            session.Start(_currentUser.Id, Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            await _quizSessionRealtimePusher.PushRealtimeWhenStartedAsync(session, cancellationToken);
        }

        public async Task NextQuestionAsync(int sessionId, CancellationToken cancellationToken)
        {
            var session = await _sessions.GetLiveAsync(sessionId, cancellationToken) ?? throw SessionNotFound();
            var hadQuestion = session.CurrentQuestionIndex >= 0;
            var hasNext = session.AdvanceQuestion(_currentUser.Id, Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            if (hasNext)
            {
                await _quizSessionRealtimePusher.PushRealtimeWhenQuestionStartedAsync(session, hadQuestion, cancellationToken);
            }
            else
            {
                await _quizSessionRealtimePusher.PushRealtimeWhenCompletedAsync(session, hadQuestion, cancellationToken);
            }
        }

        /// <summary>Ends the session from the live host controls and pushes the final standings.</summary>
        public async Task EndLiveAsync(int sessionId, CancellationToken cancellationToken)
        {
            var session = await _sessions.GetLiveAsync(sessionId, cancellationToken) ?? throw SessionNotFound();
            session.End(_currentUser.Id, Now);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            await _quizSessionRealtimePusher.PushRealtimeWhenEndedAsync(session, cancellationToken);
        }

        private static NotFoundException SessionNotFound() => new("Session not found");
    }
}
