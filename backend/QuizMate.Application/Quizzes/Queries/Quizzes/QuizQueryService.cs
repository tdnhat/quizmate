using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Queries.Quizzes
{
    /// <summary>Single-quiz reads allow the owner and admins to read private/draft quizzes; authoring reads enforce ownership.</summary>
    internal sealed class QuizQueryService : IQuizQueryService
    {
        private readonly IQuizRepository _quizRepository;
        private readonly IQuizPermissionChecker _quizPermissions;
        private readonly IQuizPublishTrackingRepository _publishTrackings;
        private readonly ICurrentUser _currentUser;

        public QuizQueryService(IQuizRepository quizRepository
            , IQuizPermissionChecker quizPermissions
            , IQuizPublishTrackingRepository publishTrackings
            , ICurrentUser currentUser)
        {
            _quizRepository = quizRepository;
            _quizPermissions = quizPermissions;
            _publishTrackings = publishTrackings;
            _currentUser = currentUser;
        }

        /// <summary>The fallback for a Studio that missed the realtime publish notice.</summary>
        public async Task<QuizPublishResponse> GetPublishStatusAsync(int id, int trackingId, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepository.GetAsync(candidate => candidate.Id == id, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissions.EnsureCanManage(quiz);

            return await _publishTrackings.GetQuery(tracking => tracking.Id == trackingId && tracking.QuizId == id)
                    .AsNoTracking()
                    .Select(QuizPublishResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Publish request not found.");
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

        public Task<TakeQuizResponse> GetByIdAsync(int id, CancellationToken cancellationToken) =>
            GetTakeQuizAsync(_quizPermissions.GetReadableQuery().Where(quiz => quiz.Id == id), cancellationToken);

        public Task<TakeQuizResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken) =>
            GetTakeQuizAsync(_quizPermissions.GetReadableQuery().Where(quiz => quiz.Slug == slug), cancellationToken);

        /// <summary>Players get the current published copy; an owner previewing a never-published quiz gets its draft.</summary>
        private async Task<TakeQuizResponse> GetTakeQuizAsync(IQueryable<Quiz> readable, CancellationToken cancellationToken)
        {
            var published = await readable.Where(quiz => quiz.PublishedId != null)
                .AsNoTracking()
                .AsSplitQuery()
                .Select(TakeQuizResponse.GetSelection())
                .FirstOrDefaultAsync(cancellationToken);
            if (published != null)
            {
                return published;
            }

            return await readable.Where(quiz => quiz.PublishedId == null)
                    .AsNoTracking()
                    .AsSplitQuery()
                    .Select(TakeQuizResponse.GetSelection(published: false))
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
        }

        public async Task<QuizResponse> GetForEditAsync(int id, CancellationToken cancellationToken)
        {
            var callerId = _currentUser.Id;
            var isAdmin = _currentUser.IsAdmin;
            var quiz = await _quizRepository.GetQuery(candidate => candidate.Id == id
                    && (isAdmin || candidate.AppUserId == callerId))
                .AsNoTracking()
                .AsSplitQuery()
                .Select(QuizResponse.GetSelection())
                .FirstOrDefaultAsync(cancellationToken);
            if (quiz != null)
            {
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
                : _quizRepository.GetQuery(quiz => quiz.PublishedId != null)
                    .AsNoTracking()
                    .ListPageAsync(filter with { IsPublic = true, Status = nameof(QuizStatus.Published) }
                        , QuizSummaryResponse.GetSelection(published: true)
                        , cancellationToken
                        , published: true);

        /// <summary>Owner and admin lists show the draft, which is what the Studio edits.</summary>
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
