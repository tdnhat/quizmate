using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.QuizSessions.Queries.QuizSessions;
using QuizMate.Contracts.QuizSession;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.QuizSessions.DomainServices;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.QuizSessions
{
    /// <summary>
    /// Session reads and host controls. Each live control saves, then pushes the change to the session through
    /// <see cref="IQuizSessionRealtimePusher"/>.
    /// </summary>
    internal sealed class QuizSessionService : IQuizSessionService
    {
        private readonly IQuizSessionRepository _sessions;
        private readonly IQuizRepository _quizzes;
        private readonly IQuizSessionResultsReader _resultsReader;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;
        private readonly IQuizSessionRealtimePusher _quizSessionRealtimePusher;

        public QuizSessionService(IQuizSessionRepository sessions
            , IQuizRepository quizzes
            , IQuizSessionResultsReader resultsReader
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider
            , IQuizSessionRealtimePusher quizSessionRealtimePusher)
        {
            _sessions = sessions;
            _quizzes = quizzes;
            _resultsReader = resultsReader;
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
            var quizTitle = await _quizzes.GetQuery(quiz => quiz.IsPublic || quiz.AppUserId == viewerId || isAdmin)
                    .AsNoTracking()
                    .Where(q => q.Id == quizId)
                    .Select(q => q.Title)
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw NotFoundException.For(nameof(Quiz), quizId);

            var session = QuizSession.Create(quizId, hostId);
            _sessions.Add(session);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return new CreateQuizSessionResponse
            {
                Id = session.Id,
                QuizId = session.QuizId,
                QuizTitle = quizTitle,
                HostId = session.HostId,
                HostName = _currentUser.UserName,
                JoinCode = session.JoinCode,
                Status = session.Status,
                CreatedAt = session.CreatedAt,
            };
        }

        public async Task<QuizSessionDetailsResponse> GetByIdAsync(int id, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            var isAdmin = _currentUser.IsAdmin;
            return await _sessions.GetQuery()
                .AsNoTracking()
                .Where(s => s.Id == id && (s.Quiz.IsPublic || s.HostId == userId || s.Quiz.AppUserId == userId ||
                    isAdmin || s.Participants.Any(p => p.UserId == userId)))
                .Select(QuizSessionDetailsResponse.GetSelection())
                .FirstOrDefaultAsync(cancellationToken) ?? throw SessionNotFound();
        }

        /// <summary>The session behind a join code, if it still accepts players.</summary>
        public async Task<QuizSessionJoinInfoResponse> GetByJoinCodeAsync(string joinCode, CancellationToken cancellationToken)
        {
            var session = await _sessions.GetQuery()
                .AsNoTracking()
                .Where(s => s.JoinCode == joinCode)
                .Select(QuizSessionJoinInfoResponse.GetSelection())
                .FirstOrDefaultAsync(cancellationToken) ?? throw SessionNotFound();

            if (session.Status is not (QuizSession.Waiting or QuizSession.Active))
            {
                throw new BadRequestException("This session is no longer accepting participants");
            }
            return session;
        }

        public Task<List<HostedQuizSessionResponse>> ListHostedAsync(CancellationToken cancellationToken)
        {
            var hostId = _currentUser.Id;
            return _sessions.GetQuery()
                .AsNoTracking()
                .Where(s => s.HostId == hostId)
                .OrderByDescending(s => s.CreatedAt)
                .Select(HostedQuizSessionResponse.GetSelection())
                .ToListAsync(cancellationToken);
        }

        /// <summary>The standings, for the host or anyone who joined the session.</summary>
        public async Task<QuizSessionResultResponse> GetResultsAsync(int id, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            var access = await _sessions.GetQuery()
                    .AsNoTracking()
                    .Where(s => s.Id == id)
                    .Select(s => new { s.HostId, Joined = s.Participants.Any(p => p.UserId == userId) })
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw SessionNotFound();
            if (access.HostId != userId && !access.Joined)
            {
                throw new ForbiddenException("Only the host or participants can view the results");
            }
            return await _resultsReader.GetAsync(id, cancellationToken);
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
