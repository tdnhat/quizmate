using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Queries.Quizzes
{
    /// <summary>Single-quiz reads allow the owner and admins to read private/draft quizzes; authoring reads enforce ownership.</summary>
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

        public Task<PagingResult<QuizSummaryResponse>> ListManageAsync(ListQuizzesRequest query, CancellationToken cancellationToken)
        {
            if (!_currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only administrators can manage all quizzes.");
            }

            return ListFilteredAsync(null, query.ToFilter(), cancellationToken);
        }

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

        public async Task<QuizResponse> GetForEditAsync(int id, CancellationToken cancellationToken)
        {
            var callerId = _currentUser.Id;
            var isAdmin = _currentUser.IsAdmin;
            var editable = _quizRepository.GetQuery(candidate => candidate.Id == id
                && (isAdmin || candidate.AppUserId == callerId)).AsNoTracking();
            var quiz = await editable
                .AsSplitQuery()
                .Select(QuizResponse.GetSelection())
                .FirstOrDefaultAsync(cancellationToken);

            if (quiz != null)
            {
                var pending = await editable.Where(candidate => candidate.DraftCategoryId != null)
                    .Select(candidate => new
                    {
                        candidate.PendingDraft,
                        candidate.DraftCategoryId,
                        CategoryName = candidate.DraftCategory!.Name,
                    })
                    .FirstOrDefaultAsync(cancellationToken);
                if (pending != null)
                {
                    quiz.ApplyDraft(pending.PendingDraft, pending.DraftCategoryId, pending.CategoryName);
                }
                return quiz;
            }

            if (await _quizRepository.AnyAsync(candidate => candidate.Id == id, cancellationToken))
            {
                throw new ForbiddenException("Only the quiz owner or an admin can change this quiz.");
            }

            throw new NotFoundException("Quiz not found.");
        }

        /// <summary>Public lists expose only published public quizzes; requests for private/unpublished quizzes return empty.</summary>
        private Task<PagingResult<QuizSummaryResponse>> ListPublicAsync(QuizListFilter filter, CancellationToken cancellationToken) =>
            filter.IsPublic == false
                ? Task.FromResult(new PagingResult<QuizSummaryResponse>([], 0, filter.Page, filter.PageSize))
                : ListFilteredAsync(null
                    , filter with { IsPublic = true, Status = nameof(QuizStatus.Published) }
                    , cancellationToken);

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
