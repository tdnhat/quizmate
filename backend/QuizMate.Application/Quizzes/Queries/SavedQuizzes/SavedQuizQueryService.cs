using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.SavedQuizzes.Responses;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Queries.SavedQuizzes
{
    /// <summary>The current user's saved quizzes. Quizzes the caller can no longer read are left out.</summary>
    internal sealed class SavedQuizQueryService : ISavedQuizQueryService
    {
        private readonly ISavedQuizRepository _savedQuizRepository;
        private readonly IQuizRepository _quizRepository;
        private readonly ICurrentUser _currentUser;

        public SavedQuizQueryService(ISavedQuizRepository savedQuizRepository
            , IQuizRepository quizRepository
            , ICurrentUser currentUser)
        {
            _savedQuizRepository = savedQuizRepository;
            _quizRepository = quizRepository;
            _currentUser = currentUser;
        }

        public async Task<SavedQuizStatusResponse> GetStatusAsync(int quizId, CancellationToken cancellationToken)
        {
            await EnsureQuizIsReadableAsync(quizId, cancellationToken);
            return new SavedQuizStatusResponse(await _savedQuizRepository.IsSavedAsync(quizId, _currentUser.Id, cancellationToken));
        }

        public Task<PagingResult<QuizSummaryResponse>> ListAsync(QuizQueryObject query, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            return _savedQuizRepository.GetQuery(save => save.AppUserId == userId)
                .AsNoTracking()
                .Select(save => save.Quiz)
                .Where(GetQuizReadFilter())
                .ListPageAsync(query.ToFilter(), QuizSummaryResponse.GetSelection(), cancellationToken);
        }

        private async Task EnsureQuizIsReadableAsync(int quizId, CancellationToken cancellationToken)
        {
            if (!await _quizRepository.GetQuery(GetQuizReadFilter()).AnyAsync(quiz => quiz.Id == quizId, cancellationToken))
            {
                throw NotFoundException.For(nameof(Quiz), quizId);
            }
        }

        private Expression<Func<Quiz, bool>> GetQuizReadFilter()
        {
            int? viewerId = _currentUser.IsAuthenticated ? _currentUser.Id : null;
            var isAdmin = _currentUser.IsAdmin;
            return quiz => quiz.IsPublic || quiz.AppUserId == viewerId || isAdmin;
        }
    }
}
