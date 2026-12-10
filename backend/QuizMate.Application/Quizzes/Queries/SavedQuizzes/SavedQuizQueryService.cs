using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.SavedQuizzes.Responses;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Queries.SavedQuizzes
{
    /// <summary>The current user's saved quizzes. Quizzes the caller can no longer read are left out.</summary>
    internal sealed class SavedQuizQueryService : ISavedQuizQueryService
    {
        private readonly ISavedQuizRepository _savedQuizRepository;
        private readonly IQuizPermissionChecker _quizPermissions;
        private readonly ICurrentUser _currentUser;

        public SavedQuizQueryService(ISavedQuizRepository savedQuizRepository
            , IQuizPermissionChecker quizPermissions
            , ICurrentUser currentUser)
        {
            _savedQuizRepository = savedQuizRepository;
            _quizPermissions = quizPermissions;
            _currentUser = currentUser;
        }

        public async Task<SavedQuizStatusResponse> GetStatusAsync(int quizId, CancellationToken cancellationToken)
        {
            await _quizPermissions.EnsureCanReadAsync(quizId, cancellationToken);
            return new SavedQuizStatusResponse(await _savedQuizRepository.IsSavedAsync(quizId, _currentUser.Id, cancellationToken));
        }

        public Task<PagingResult<QuizSummaryResponse>> ListAsync(ListQuizzesRequest query, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            return _savedQuizRepository.GetQuery(save => save.UserId == userId)
                .AsNoTracking()
                .Select(save => save.Quiz)
                .Where(_quizPermissions.GetReadFilter())
                // Saved quizzes show what callers can take, so a quiz appears once it has a published copy.
                .Where(quiz => quiz.PublishedId != null)
                .ListPageAsync(query.ToFilter(), QuizSummaryResponse.GetSelection(published: true), cancellationToken, published: true);
        }
    }
}
