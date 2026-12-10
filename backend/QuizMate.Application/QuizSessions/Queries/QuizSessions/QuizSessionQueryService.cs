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
            if (_currentUser.IsGuest)
            {
                if (_currentUser.GuestSessionId != id)
                {
                    throw new NotFoundException("Session not found");
                }

                return await _sessions.GetQuery()
                    .AsNoTracking()
                    .Where(s => s.Id == id)
                    .Select(QuizSessionDetailsResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken) ?? throw new NotFoundException("Session not found");
            }

            var userId = _currentUser.Id;
            var isAdmin = _currentUser.IsAdmin;
            return await _sessions.GetQuery()
                .AsNoTracking()
                .Where(s => s.Id == id && (s.Quiz.IsPublic || s.HostId == userId || s.Quiz.OwnerId == userId ||
                    isAdmin || s.Participants.Any(p => p.UserId == userId)))
                .Select(QuizSessionDetailsResponse.GetSelection())
                .FirstOrDefaultAsync(cancellationToken) ?? throw new NotFoundException("Session not found");
        }

        /// <summary>The invitation resolves only while the session still accepts participants.</summary>
        public async Task<QuizSessionJoinInfoResponse> GetByJoinCodeAsync(string joinCode, CancellationToken cancellationToken)
        {
            var session = await _sessions.GetQuery()
                .AsNoTracking()
                .Where(s => s.JoinCode == joinCode)
                .Select(QuizSessionJoinInfoResponse.GetSelection())
                .FirstOrDefaultAsync(cancellationToken) ?? throw new NotFoundException("Session not found");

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
                .ThenByDescending(s => s.Id)
                .Select(HostedQuizSessionResponse.GetSelection())
                .ToListAsync(cancellationToken);
        }

        public async Task<QuizSessionResultResponse> GetResultsAsync(int id, CancellationToken cancellationToken)
        {
            if (_currentUser.IsGuest)
            {
                if (_currentUser.GuestSessionId != id || !_currentUser.GuestId.HasValue)
                {
                    throw new ForbiddenException("Only the host or participants can view the results");
                }

                var guestId = _currentUser.GuestId.Value;
                var guestAccess = await _sessions.GetQuery()
                        .AsNoTracking()
                        .Where(s => s.Id == id)
                        .Select(s => new { Joined = s.Participants.Any(p => p.GuestId == guestId) })
                        .FirstOrDefaultAsync(cancellationToken)
                    ?? throw new NotFoundException("Session not found");
                if (!guestAccess.Joined)
                {
                    throw new ForbiddenException("Only the host or participants can view the results");
                }

                return await _resultsReader.GetAsync(id, cancellationToken);
            }

            var userId = _currentUser.Id;
            var access = await _sessions.GetQuery()
                    .AsNoTracking()
                    .Where(s => s.Id == id)
                    .Select(s => new { s.HostId, Joined = s.Participants.Any(p => p.UserId == userId) })
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Session not found");
            if (access.HostId != userId && !access.Joined)
            {
                throw new ForbiddenException("Only the host or participants can view the results");
            }
            return await _resultsReader.GetAsync(id, cancellationToken);
        }
    }
}
