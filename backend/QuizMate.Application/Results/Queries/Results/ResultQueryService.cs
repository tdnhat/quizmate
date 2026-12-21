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
        private readonly IResultSubmissionKeyRepository _submissionKeyRepo;
        private readonly IAssignmentRepository _assignmentRepo;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public ResultQueryService(IResultRepository resultRepo
            , IResultSubmissionKeyRepository submissionKeyRepo
            , IAssignmentRepository assignmentRepo
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _resultRepo = resultRepo;
            _submissionKeyRepo = submissionKeyRepo;
            _assignmentRepo = assignmentRepo;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        public Task<PagingResult<ResultSummaryResponse>> ListAllAsync(ListAllResultsRequest request, CancellationToken cancellationToken)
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
                // Contains translates to ILIKE, so no ToLower: it would wrap the columns in lower().
                var term = request.Search.Trim();
                query = query.Where(result => result.User.DisplayName.Contains(term)
                    || result.User.UserName!.Contains(term)
                    || result.Publication.Title.Contains(term));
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

        public Task<PagingResult<ResultSummaryResponse>> ListMineAsync(PagingRequest request, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            var ordered = _resultRepo.GetQuery(result => result.UserId == userId)
                .OrderByDescending(result => result.AttemptedAt);
            return ListPageAsync(ordered, request, cancellationToken);
        }

        private async Task<PagingResult<ResultSummaryResponse>> ListPageAsync(
            IOrderedQueryable<Result> query, PagingRequest request, CancellationToken cancellationToken
            , bool includeStudentName = false)
        {
            var page = await query.ThenByDescending(result => result.Id)
                .AsNoTracking()
                .Select(ResultSummaryResponse.GetSelection(includeStudentName))
                .ToPagingResultAsync(request, cancellationToken);

            var hiddenAssignmentIds = await GetHiddenAssignmentIdsAsync(page.Items.Select(result => (result.UserId, result.AssignmentId)), cancellationToken);
            foreach (var result in page.Items.Where(result => IsHidden(result.UserId, result.AssignmentId, hiddenAssignmentIds)))
            {
                result.HideTotals();
            }
            var now = _timeProvider.GetUtcNow();
            foreach (var item in page.Items)
            {
                if (item.UserId != _currentUser.Id || item.AssignmentId != null || item.ExamSettings is not { } policy
                    || policy.RevealAnswers(now)) continue;
                var score = item.Score;
                item.HideTotals();
                if (policy.RevealScore(now))
                {
                    item.ScoreOnly = true;
                    item.Score = score;
                }
            }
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

        public async Task<ResultSubmissionStatusResponse> GetSubmissionStatusAsync(Guid clientSubmissionId, CancellationToken cancellationToken)
        {
            if (clientSubmissionId == Guid.Empty)
            {
                throw new BadRequestException("Client submission ID must not be empty.");
            }

            var existing = await _submissionKeyRepo.FindByUserAndClientIdAsync(_currentUser.Id, clientSubmissionId, cancellationToken);
            if (existing == null)
            {
                return new ResultSubmissionStatusResponse("NotFound", null);
            }

            return new ResultSubmissionStatusResponse(existing.Status.ToString(), existing.ResultId);
        }

        private async Task PrepareResultsAsync(IReadOnlyCollection<ResultResponse> results, CancellationToken cancellationToken)
        {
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

            var hiddenAssignmentIds = await GetHiddenAssignmentIdsAsync(results.Select(result => (result.UserId, result.AssignmentId)), cancellationToken);
            foreach (var result in results.Where(result => IsHidden(result.UserId, result.AssignmentId, hiddenAssignmentIds)))
            {
                HideAnswers(result);
            }
            var now = _timeProvider.GetUtcNow();
            foreach (var item in results)
            {
                if (item.UserId != _currentUser.Id || item.AssignmentId != null || item.Quiz.ExamSettings is not { } policy
                    || policy.RevealAnswers(now)) continue;
                var score = item.Score;
                HideAnswers(item);
                item.Quiz.Questions.Clear();
                item.ResultAnswers.Clear();
                if (policy.RevealScore(now))
                {
                    item.ScoreOnly = true;
                    item.Score = score;
                }
            }
        }

        /// <summary>The caller's own assignment attempts stay hidden until the assignment reveals its answers.</summary>
        private async Task<IReadOnlySet<int>> GetHiddenAssignmentIdsAsync(
            IEnumerable<(int UserId, int? AssignmentId)> results, CancellationToken cancellationToken)
        {
            var callerId = _currentUser.Id;
            var assignmentIds = results
                .Where(result => result.UserId == callerId && result.AssignmentId.HasValue)
                .Select(result => result.AssignmentId!.Value)
                .Distinct()
                .ToList();
            if (assignmentIds.Count == 0)
            {
                return new HashSet<int>();
            }

            var now = _timeProvider.GetUtcNow().UtcDateTime;
            var assignments = await _assignmentRepo.GetQuery(assignment => assignmentIds.Contains(assignment.Id))
                .AsNoTracking()
                .ToListAsync(cancellationToken);
            return assignments
                .Where(assignment => !assignment.AreAnswersRevealed(now))
                .Select(assignment => assignment.Id)
                .ToHashSet();
        }

        private bool IsHidden(int userId, int? assignmentId, IReadOnlySet<int> hiddenAssignmentIds)
            => userId == _currentUser.Id
                && assignmentId.HasValue
                && hiddenAssignmentIds.Contains(assignmentId.Value);

        private static void HideAnswers(ResultResponse result)
        {
            // Totals change with each answer, so comparing attempts would reveal which answers are correct.
            result.AnswersRevealed = false;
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
