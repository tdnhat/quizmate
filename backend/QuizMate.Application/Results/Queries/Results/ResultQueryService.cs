using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Common;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Results.Entities;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Results.Queries.Results
{
    internal sealed class ResultQueryService : IResultQueryService
    {
        private readonly IResultRepository _resultRepo;
        private readonly IAssignmentRepository _assignmentRepo;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public ResultQueryService(IResultRepository resultRepo
            , IAssignmentRepository assignmentRepo
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _resultRepo = resultRepo;
            _assignmentRepo = assignmentRepo;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        public Task<PagingResult<ResultResponse>> ListAllAsync(ListAllResultsRequest request, CancellationToken cancellationToken)
        {
            if (!_currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only administrators can list every result.");
            }

            var query = _resultRepo.GetQuery();
            if (request.IsPassed is bool isPassed)
            {
                query = query.Where(result => result.IsPassed == isPassed);
            }
            if (request.Source is ResultSource source)
            {
                query = query.Where(result => result.Source == source);
            }
            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var term = request.Search.Trim().ToLowerInvariant();
                query = query.Where(result => result.User.DisplayName.ToLower().Contains(term)
                    || result.User.UserName!.ToLower().Contains(term)
                    || result.Publication.Title.ToLower().Contains(term));
            }

            var ordered = (request.SortBy, request.IsDescending) switch
            {
                ("score", true) => query.OrderByDescending(result => result.Score),
                ("score", false) => query.OrderBy(result => result.Score),
                (_, false) => query.OrderBy(result => result.AttemptedAt),
                _ => query.OrderByDescending(result => result.AttemptedAt)
            };
            return ListPageAsync(ordered, request, cancellationToken, includeStudentName: true);
        }

        public Task<PagingResult<ResultResponse>> ListMineAsync(PagingRequest request, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            var ordered = _resultRepo.GetQuery(result => result.UserId == userId)
                .OrderByDescending(result => result.AttemptedAt);
            return ListPageAsync(ordered, request, cancellationToken);
        }

        private async Task<PagingResult<ResultResponse>> ListPageAsync(
            IOrderedQueryable<Result> query, PagingRequest request, CancellationToken cancellationToken
            , bool includeStudentName = false)
        {
            var page = await query.ThenByDescending(result => result.Id)
                .AsNoTracking()
                .AsSplitQuery()
                .Select(ResultResponse.GetSelection(includeStudentName))
                .ToPagingResultAsync(request, cancellationToken);
            await PrepareResultsAsync(page.Items, cancellationToken);
            return page;
        }

        public async Task<ResultResponse> GetByIdAsync(int id, CancellationToken cancellationToken)
        {
            var callerId = _currentUser.Id;
            var query = _resultRepo.GetQuery(result => result.Id == id)
                .AsNoTracking()
                .AsSplitQuery();
            if (!_currentUser.IsAdmin)
            {
                query = query.Where(result => result.UserId == callerId);
            }

            var response = await query.Select(ResultResponse.GetSelection(_currentUser.IsAdmin))
                .FirstOrDefaultAsync(cancellationToken);
            if (response != null)
            {
                await PrepareResultsAsync([response], cancellationToken);
                return response;
            }

            if (!_currentUser.IsAdmin && await _resultRepo.AnyAsync(result => result.Id == id, cancellationToken))
            {
                throw new ForbiddenException("You can only read your own results.");
            }
            throw new NotFoundException("Result not found.");
        }

        private async Task PrepareResultsAsync(IReadOnlyCollection<ResultResponse> results, CancellationToken cancellationToken)
        {
            var callerId = _currentUser.Id;
            var originalIds = results.Where(result => result.RetryOfResultId.HasValue)
                .Select(result => result.RetryOfResultId!.Value)
                .Distinct()
                .ToList();
            if (originalIds.Count > 0)
            {
                var missed = await _resultRepo.GetQuery(result => originalIds.Contains(result.Id))
                    .AsNoTracking()
                    .SelectMany(result => result.ResultAnswers)
                    .Where(answer => !answer.IsCorrect)
                    .Select(answer => new { answer.ResultId, answer.QuestionId })
                    .ToListAsync(cancellationToken);
                var byResult = missed.ToLookup(answer => answer.ResultId, answer => answer.QuestionId);
                foreach (var retry in results.Where(result => result.RetryOfResultId.HasValue))
                {
                    var questionIds = byResult[retry.RetryOfResultId!.Value].ToHashSet();
                    retry.Quiz.Questions.RemoveAll(question => !questionIds.Contains(question.Id));
                    retry.Quiz.QuestionCount = retry.Quiz.Questions.Count;
                }
            }

            var assignmentIds = results
                .Where(result => result.UserId == callerId && result.AssignmentId.HasValue)
                .Select(result => result.AssignmentId!.Value)
                .Distinct()
                .ToList();
            if (assignmentIds.Count == 0)
            {
                return;
            }

            var now = _timeProvider.GetUtcNow().UtcDateTime;
            var assignments = await _assignmentRepo.GetQuery(assignment => assignmentIds.Contains(assignment.Id))
                .AsNoTracking()
                .ToListAsync(cancellationToken);
            var hiddenAssignmentIds = assignments
                .Where(assignment => !assignment.AreAnswersRevealed(now))
                .Select(assignment => assignment.Id)
                .ToHashSet();

            foreach (var result in results.Where(result =>
                result.UserId == callerId
                && result.AssignmentId.HasValue
                && hiddenAssignmentIds.Contains(result.AssignmentId.Value)))
            {
                HideAnswers(result);
            }
        }

        private static void HideAnswers(ResultResponse result)
        {
            result.AnswersRevealed = false;

            // Totals change with each answer, so comparing attempts would reveal which answers are correct.
            result.Score = 0m;
            result.CorrectAnswersCount = 0;
            result.IncorrectAnswersCount = 0;
            result.IsPassed = false;
            result.PassRate = 0d;
            foreach (var answer in result.ResultAnswers)
            {
                answer.IsCorrect = null;
                answer.EarnedPoints = null;
            }

            // Grading config, match pairs and order positions give the correct answers away as much as IsCorrect does.
            foreach (var question in result.Quiz.Questions)
            {
                question.Explanation = null;
                question.GradingConfig = null;
                if (question.QuestionType == nameof(QuestionType.FillInTheBlank))
                {
                    question.Answers.Clear();
                    continue;
                }

                foreach (var answer in question.Answers)
                {
                    answer.IsCorrect = false;
                    answer.Explanation = string.Empty;
                    answer.MatchText = null;
                    answer.OrderIndex = null;
                }
            }
        }
    }
}
