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
        private readonly IQuizSessionRepository _quizSessionRepo;
        private readonly IQuizSessionResultsProvider _quizSessionResultsProvider;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public QuizSessionQueryService(IQuizSessionRepository quizSessionRepo
            , IQuizSessionResultsProvider quizSessionResultsProvider
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _quizSessionRepo = quizSessionRepo;
            _quizSessionResultsProvider = quizSessionResultsProvider;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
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
            return await _quizSessionRepo.GetAccessibleByIdQuery(id, userId, isAdmin)
                .AsNoTracking()
                .Select(QuizSessionDetailsResponse.GetSelection())
                .FirstOrDefaultAsync(cancellationToken) ?? throw new NotFoundException("Session not found");
        }

        public async Task<QuizSessionJoinResponse> GetByJoinCodeAsync(string joinCode, CancellationToken cancellationToken)
        {
            var normalized = QuizSession.NormalizeJoinCode(joinCode);
            var legacyLowerCase = normalized.ToLowerInvariant();
            var session = await _quizSessionRepo.GetQuery()
                .AsNoTracking()
                .Where(session => session.JoinCode == normalized || session.JoinCode == legacyLowerCase)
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
            return _quizSessionRepo.GetByHostQuery(hostId)
                .AsNoTracking()
                .OrderByDescending(session => session.CreatedAt)
                .ThenByDescending(session => session.Id)
                .Select(HostedQuizSessionResponse.GetSelection())
                .ToListAsync(cancellationToken);
        }

        public async Task<QuizSessionResultResponse> GetResultsAsync(int id, CancellationToken cancellationToken)
        {
            await EnsureHostOrParticipantAsync(id, "Only the host or participants can view the results", cancellationToken);
            return await _quizSessionResultsProvider.GetAsync(id, cancellationToken);
        }

        public async Task<QuizSessionAnswerKeyResponse> GetAnswerKeyAsync(int id, int questionId, CancellationToken cancellationToken)
        {
            await EnsureHostOrParticipantAsync(id, "Only the host or participants can view the answers", cancellationToken);

            var session = await _quizSessionRepo.FindLiveAsync(id, cancellationToken)
                ?? throw new NotFoundException("Session not found");
            var canReveal = session.CanRevealAnswer(questionId, _timeProvider.GetUtcNow().UtcDateTime)
                ?? throw new NotFoundException("Question not found in this session");
            if (!canReveal)
            {
                throw new ConflictException("The answer is shown once time is up for this question.");
            }

            var question = session.Publication.Questions.First(question => question.Id == questionId);
            var answers = question.Answers.OrderBy(answer => answer.Index).ToList();
            var response = new QuizSessionAnswerKeyResponse
            {
                QuestionId = question.Id,
                Explanation = question.Explanation,
            };

            switch (question.QuestionType)
            {
                case QuestionType.FillInTheBlank:
                    response.CorrectAnswers = answers.Select(answer => answer.Text).ToList();
                    break;
                case QuestionType.Matching:
                    response.CorrectAnswers = answers
                        .Where(answer => answer.MatchText != null)
                        .Select(answer => $"{answer.Text} → {answer.MatchText}")
                        .ToList();
                    break;
                case QuestionType.Ordering:
                    var ordered = answers.OrderBy(answer => answer.OrderIndex ?? answer.Index).ToList();
                    response.CorrectAnswerIds = ordered.Select(answer => answer.Id).ToList();
                    response.CorrectAnswers = ordered.Select(answer => answer.Text).ToList();
                    break;
                default:
                    var correct = answers.Where(answer => answer.IsCorrect).ToList();
                    response.CorrectAnswerIds = correct.Select(answer => answer.Id).ToList();
                    response.CorrectAnswers = correct.Select(answer => answer.Text).ToList();
                    break;
            }

            return response;
        }

        private async Task EnsureHostOrParticipantAsync(int id, string forbiddenMessage, CancellationToken cancellationToken)
        {
            if (_currentUser.IsGuest)
            {
                if (_currentUser.GuestSessionId != id || !_currentUser.GuestId.HasValue)
                {
                    throw new ForbiddenException(forbiddenMessage);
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
                    throw new ForbiddenException(forbiddenMessage);
                }

                return;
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
                throw new ForbiddenException(forbiddenMessage);
            }
        }
    }
}
