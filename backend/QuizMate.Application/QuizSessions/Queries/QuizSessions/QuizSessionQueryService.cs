using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuizSessions.Responses;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.QuizSessions.Repositories;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.QuizSessions.Queries.QuizSessions
{
    internal sealed class QuizSessionQueryService : IQuizSessionQueryService
    {
        private readonly IQuizSessionRepository _sessions;
        private readonly IQuizSessionResultsReader _resultsReader;
        private readonly ICurrentUser _currentUser;

        public QuizSessionQueryService(IQuizSessionRepository sessions
            , IQuizSessionResultsReader resultsReader
            , ICurrentUser currentUser)
        {
            _sessions = sessions;
            _resultsReader = resultsReader;
            _currentUser = currentUser;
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

        /// <summary>The invitation resolves only while the session still accepts players.</summary>
        public async Task<QuizSessionJoinInfoResponse> GetByJoinCodeAsync(string joinCode, CancellationToken cancellationToken)
        {
            var session = await _sessions.GetQuery()
                .AsNoTracking()
                .Where(s => s.JoinCode == joinCode)
                .Select(QuizSessionJoinInfoResponse.GetSelection())
                .FirstOrDefaultAsync(cancellationToken) ?? throw SessionNotFound();

            if (session.Status is not (nameof(QuizSessionStatus.Waiting) or nameof(QuizSessionStatus.Active)))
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

        private static NotFoundException SessionNotFound() => new("Session not found");
    }
}
