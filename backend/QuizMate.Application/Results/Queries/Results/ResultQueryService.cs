using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Common;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Results.Responses;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Results.Entities;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Results.Queries.Results
{
    /// <summary>
    /// A result owned by another user returns 403 to non-admin callers. A student reading their own attempt at an exam
    /// assignment gets it without correctness, points per answer or explanations until the assignment reveals its answers.
    /// </summary>
    internal sealed class ResultQueryService : IResultQueryService
    {
        private readonly IResultRepository _resultRepository;
        private readonly IAssignmentRepository _assignmentRepository;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public ResultQueryService(IResultRepository resultRepository
            , IAssignmentRepository assignmentRepository
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _resultRepository = resultRepository;
            _assignmentRepository = assignmentRepository;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        public Task<PagingResult<ResultResponse>> ListAllAsync(PagingRequest request, CancellationToken cancellationToken)
        {
            if (!_currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only administrators can list every result.");
            }

            return ListPageAsync(_resultRepository.GetQuery(), request, cancellationToken);
        }

        public Task<PagingResult<ResultResponse>> ListMineAsync(PagingRequest request, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            return ListPageAsync(_resultRepository.GetQuery(result => result.UserId == userId), request, cancellationToken);
        }

        private async Task<PagingResult<ResultResponse>> ListPageAsync(
            IQueryable<Result> query, PagingRequest request, CancellationToken cancellationToken)
        {
            var page = await query.AsNoTracking()
                .AsSplitQuery()
                .OrderByDescending(result => result.AttemptedAt)
                .ThenByDescending(result => result.Id)
                .Select(ResultResponse.GetSelection())
                .ToPagingResultAsync(request, cancellationToken);
            await HideUnrevealedAnswersAsync(page.Items, cancellationToken);
            return page;
        }

        public async Task<ResultResponse> GetByIdAsync(int id, CancellationToken cancellationToken)
        {
            var callerId = _currentUser.Id;
            var query = _resultRepository.GetQuery(result => result.Id == id)
                .AsNoTracking()
                .AsSplitQuery();
            if (!_currentUser.IsAdmin)
            {
                query = query.Where(result => result.UserId == callerId);
            }

            var response = await query.Select(ResultResponse.GetSelection()).FirstOrDefaultAsync(cancellationToken);
            if (response != null)
            {
                await HideUnrevealedAnswersAsync([response], cancellationToken);
                return response;
            }

            if (!_currentUser.IsAdmin && await _resultRepository.AnyAsync(result => result.Id == id, cancellationToken))
            {
                throw new ForbiddenException("You can only read your own results.");
            }
            throw new NotFoundException("Result not found.");
        }

        /// <summary>Teachers and admins reading another user's attempt keep the full review.</summary>
        private async Task HideUnrevealedAnswersAsync(IReadOnlyCollection<ResultResponse> results, CancellationToken cancellationToken)
        {
            var callerId = _currentUser.Id;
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
            var assignments = await _assignmentRepository.GetQuery(assignment => assignmentIds.Contains(assignment.Id))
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
