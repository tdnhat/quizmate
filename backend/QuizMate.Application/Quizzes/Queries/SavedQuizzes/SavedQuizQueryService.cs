using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Contracts.SavedQuizzes.Responses;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Queries.SavedQuizzes
{
    internal sealed class SavedQuizQueryService : ISavedQuizQueryService
    {
        private readonly ISavedQuizRepository _savedQuizRepo;
        private readonly IQuizPermissionChecker _quizPermissionChecker;
        private readonly ICurrentUser _currentUser;

        public SavedQuizQueryService(ISavedQuizRepository savedQuizRepo
            , IQuizPermissionChecker quizPermissionChecker
            , ICurrentUser currentUser)
        {
            _savedQuizRepo = savedQuizRepo;
            _quizPermissionChecker = quizPermissionChecker;
            _currentUser = currentUser;
        }

        public async Task<SavedQuizStatusResponse> GetStatusAsync(int quizId, CancellationToken cancellationToken)
        {
            await _quizPermissionChecker.EnsureCanReadAsync(quizId, cancellationToken);
            return new SavedQuizStatusResponse(await _savedQuizRepo.IsSavedAsync(quizId, _currentUser.Id, cancellationToken));
        }

        public Task<PagingResult<QuizSummaryResponse>> ListAsync(ListQuizzesRequest query, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            return _savedQuizRepo.GetQuery(save => save.UserId == userId)
                .AsNoTracking()
                .Select(save => save.Quiz)
                .Where(_quizPermissionChecker.GetReadFilter())
                // Saved quizzes show what callers can take, so a quiz appears once it has a published copy.
                .Where(quiz => quiz.PublishedId != null)
                .ListPageAsync(query.ToFilter(), QuizSummaryResponse.GetSelection(published: true), cancellationToken, published: true);
        }
    }
}
