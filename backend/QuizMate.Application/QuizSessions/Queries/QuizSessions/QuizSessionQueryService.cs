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
        private readonly IQuizSessionRepository quizSessionRepo;
        private readonly IQuizSessionResultsProvider _resultsProvider;
        private readonly ICurrentUser _currentUser;

        public QuizSessionQueryService(IQuizSessionRepository quizSessionRepo
            , IQuizSessionResultsProvider resultsProvider
            , ICurrentUser currentUser)
        {
            _quizSessionRepo = quizSessionRepo;
            _resultsProvider = resultsProvider;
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

                return await _quizSessionRepo.GetQuery()
                    .AsNoTracking()
                    .Where(session => session.Id == id)
                    .Select(QuizSessionDetailsResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken) ?? throw new NotFoundException("Session not found");
            }

            var userId = _currentUser.Id;
            var isAdmin = _currentUser.IsAdmin;
            return await _quizSessionRepo.GetQuery()
                .AsNoTracking()
                .Where(session => session.Id == id && (session.Quiz.IsPublic || session.HostId == userId || session.Quiz.OwnerId == userId ||
                    isAdmin || session.Participants.Any(participant => participant.UserId == userId)))
                .Select(QuizSessionDetailsResponse.GetSelection())
                .FirstOrDefaultAsync(cancellationToken) ?? throw new NotFoundException("Session not found");
        }

        /// <summary>The invitation resolves only while the session still accepts participants.</summary>
        public async Task<QuizSessionJoinResponse> GetByJoinCodeAsync(string joinCode, CancellationToken cancellationToken)
        {
            var session = await _quizSessionRepo.GetQuery()
                .AsNoTracking()
                .Where(session => session.JoinCode == joinCode)
                .Select(QuizSessionJoinResponse.GetSelection())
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
            return _quizSessionRepo.GetQuery()
                .AsNoTracking()
                .Where(session => session.HostId == hostId)
                .OrderByDescending(session => session.CreatedAt)
                .ThenByDescending(session => session.Id)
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
                var guestAccess = await _quizSessionRepo.GetQuery()
                        .AsNoTracking()
                        .Where(session => session.Id == id)
                        .Select(session => new { Joined = session.Participants.Any(participant => participant.GuestId == guestId) })
                        .FirstOrDefaultAsync(cancellationToken)
                    ?? throw new NotFoundException("Session not found");
                if (!guestAccess.Joined)
                {
                    throw new ForbiddenException("Only the host or participants can view the results");
                }

                return await _resultsProvider.GetAsync(id, cancellationToken);
            }

            var userId = _currentUser.Id;
            var access = await _quizSessionRepo.GetQuery()
                    .AsNoTracking()
                    .Where(session => session.Id == id)
                    .Select(session => new { session.HostId, Joined = session.Participants.Any(participant => participant.UserId == userId) })
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Session not found");
            if (access.HostId != userId && !access.Joined)
            {
                throw new ForbiddenException("Only the host or participants can view the results");
            }
            return await _resultsProvider.GetAsync(id, cancellationToken);
        }
    }
}
