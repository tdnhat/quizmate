using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Queries.Quizzes
{
    /// <summary>Single-quiz reads also allow the owner and admins to read private quizzes.</summary>
    internal sealed class QuizQueryService : IQuizQueryService
    {
        private readonly IQuizRepository _quizRepository;
        private readonly IQuizPermissionChecker _quizPermissions;
        private readonly ICurrentUser _currentUser;

        public QuizQueryService(IQuizRepository quizRepository
            , IQuizPermissionChecker quizPermissions
            , ICurrentUser currentUser)
        {
            _quizRepository = quizRepository;
            _quizPermissions = quizPermissions;
            _currentUser = currentUser;
        }

        public Task<PagingResult<QuizSummaryResponse>> ListAsync(ListQuizzesRequest query, CancellationToken cancellationToken) =>
            ListPublicAsync(query.ToFilter(), cancellationToken);

        public Task<PagingResult<QuizSummaryResponse>> ListMineAsync(ListQuizzesRequest query, CancellationToken cancellationToken) =>
            ListFilteredAsync(_currentUser.Id, query.ToFilter(), cancellationToken);

        public Task<PagingResult<QuizSummaryResponse>> ListByCategoryAsync(string categorySlug, ListQuizzesRequest query, CancellationToken cancellationToken) =>
            ListPublicAsync(query.ToFilter() with { CategorySlug = categorySlug }, cancellationToken);

        public async Task<TakeQuizResponse> GetByIdAsync(int id, CancellationToken cancellationToken) =>
            await _quizPermissions.GetReadableQuery()
                    .AsNoTracking()
                    .AsSplitQuery()
                    .Where(quiz => quiz.Id == id)
                    .Select(TakeQuizResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");

        public async Task<TakeQuizResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken) =>
            await _quizPermissions.GetReadableQuery()
                    .AsNoTracking()
                    .AsSplitQuery()
                    .Where(quiz => quiz.Slug == slug)
                    .Select(TakeQuizResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");

        /// <summary>Public lists ignore a request for private quizzes and return an empty page.</summary>
        private Task<PagingResult<QuizSummaryResponse>> ListPublicAsync(QuizListFilter filter, CancellationToken cancellationToken) =>
            filter.IsPublic == false
                ? Task.FromResult(new PagingResult<QuizSummaryResponse>([], 0, filter.Page, filter.PageSize))
                : ListFilteredAsync(null, filter with { IsPublic = true }, cancellationToken);

        private Task<PagingResult<QuizSummaryResponse>> ListFilteredAsync(int? ownerId, QuizListFilter filter, CancellationToken cancellationToken)
        {
            var query = _quizRepository.GetQuery().AsNoTracking();
            if (ownerId != null)
            {
                query = query.Where(quiz => quiz.AppUserId == ownerId);
            }
            return query.ListPageAsync(filter, QuizSummaryResponse.GetSelection(), cancellationToken);
        }
    }
}
