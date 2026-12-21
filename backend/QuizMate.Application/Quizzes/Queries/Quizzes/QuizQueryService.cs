using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Assignments.Queries.Assignments;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Queries.Quizzes
{
    internal sealed class QuizQueryService : IQuizQueryService
    {
        private readonly IQuizRepository _quizRepo;
        private readonly IQuizPermissionChecker _quizPermissionChecker;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _clock;

        public QuizQueryService(IQuizRepository quizRepo
            , IQuizPermissionChecker quizPermissionChecker
            , ICurrentUser currentUser, TimeProvider clock)
        {
            _quizRepo = quizRepo;
            _quizPermissionChecker = quizPermissionChecker;
            _currentUser = currentUser;
            _clock = clock;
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

        public Task<PagingResult<QuizSummaryResponse>> ListBySubjectAsync(string subjectSlug, ListQuizzesRequest query, CancellationToken cancellationToken) =>
            ListPublicAsync(query.ToFilter() with { SubjectSlug = subjectSlug }, cancellationToken);

        public Task<TakeQuizResponse> GetByIdAsync(int id, CancellationToken cancellationToken) =>
            GetTakeQuizAsync(_quizPermissionChecker.GetReadableQuery().Where(quiz => quiz.Id == id), cancellationToken);

        private async Task<TakeQuizResponse> GetTakeQuizAsync(IQueryable<Quiz> readable, CancellationToken cancellationToken)
        {
            var published = await readable.Where(quiz => quiz.PublishedId != null)
                .AsNoTracking()
                .AsSplitQuery()
                .Select(TakeQuizResponse.GetSelection())
                .FirstOrDefaultAsync(cancellationToken);
            var takeQuiz = published
                ?? await readable.Where(quiz => quiz.PublishedId == null)
                    .AsNoTracking()
                    .AsSplitQuery()
                    .Select(TakeQuizResponse.GetSelection(published: false))
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");

            var policy = takeQuiz.ExamSettings;
            var callerId = _currentUser.IsAuthenticated ? _currentUser.Id : 0;
            if (policy != null && takeQuiz.PublishedId is int revision)
            {
                if (policy.RequireLogin && !_currentUser.IsAuthenticated)
                    takeQuiz.AccessBlock = "login";
                else if (!policy.IsOpen(_clock.GetUtcNow()))
                    takeQuiz.AccessBlock = "schedule";
                else if (policy.MaxAttempts is int limit && await readable.SelectMany(q => q.Results)
                    .CountAsync(r => r.UserId == callerId && r.PublishedId == revision && r.AssignmentId == null, cancellationToken) >= limit)
                    takeQuiz.AccessBlock = "attempts";
                if (takeQuiz.AccessBlock != null)
                {
                    takeQuiz.Questions.Clear();
                    return takeQuiz;
                }
            }
            AssignmentQuizPreparer.Prepare(takeQuiz, takeQuiz.PublishedId ?? takeQuiz.Id,
                callerId, policy?.ShuffleAnswers == true, policy?.ShuffleQuestions == true);
            return takeQuiz;
        }

        public async Task<QuizResponse> GetForEditAsync(int id, CancellationToken cancellationToken)
        {
            var callerId = _currentUser.Id;
            var isAdmin = _currentUser.IsAdmin;
            var quiz = await _quizRepo.GetQuery(candidate => candidate.Id == id
                    && (isAdmin || candidate.OwnerId == callerId))
                .AsNoTracking()
                .AsSplitQuery()
                .Select(QuizResponse.GetSelection())
                .FirstOrDefaultAsync(cancellationToken);
            if (quiz != null)
            {
                return quiz;
            }

            if (await _quizRepo.AnyAsync(candidate => candidate.Id == id, cancellationToken))
            {
                throw new ForbiddenException("Only the quiz owner or an admin can change this quiz.");
            }

            throw new NotFoundException("Quiz not found.");
        }

        private Task<PagingResult<QuizSummaryResponse>> ListPublicAsync(QuizListFilter filter, CancellationToken cancellationToken) =>
            filter.IsPublic == false
                ? Task.FromResult(new PagingResult<QuizSummaryResponse>([], 0, filter.Page, filter.PageSize))
                : _quizRepo.GetQuery(quiz => quiz.PublishedId != null)
                    .Where(quiz => quiz.PublishedCopy!.Subject.Grade.Curriculum.Code == Domain.Constants.CurriculumDefaults.Code)
                    .AsNoTracking()
                    .ListPageAsync(filter with { IsPublic = true, Status = nameof(QuizStatus.Published) }
                        , QuizSummaryResponse.GetSelection(published: true)
                        , cancellationToken
                        , published: true);

        private Task<PagingResult<QuizSummaryResponse>> ListFilteredAsync(int? ownerId, QuizListFilter filter, CancellationToken cancellationToken)
        {
            var query = _quizRepo.GetQuery().AsNoTracking();
            if (ownerId != null)
            {
                query = query.Where(quiz => quiz.OwnerId == ownerId);
            }
            return query.ListPageAsync(filter, QuizSummaryResponse.GetSelection(), cancellationToken);
        }
    }
}
