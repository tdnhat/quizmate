using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Common;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.QuestionBank.Requests;
using QuizMate.Contracts.QuestionBank.Responses;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.QuestionBank.Repositories;

namespace QuizMate.Application.QuestionBank.Queries.QuestionBank
{
    internal sealed class QuestionBankQueryService : IQuestionBankQueryService
    {
        private readonly IQuestionBankRepository _questionBankRepo;
        private readonly ICurrentUser _currentUser;

        public QuestionBankQueryService(IQuestionBankRepository questionBankRepo
            , ICurrentUser currentUser)
        {
            _questionBankRepo = questionBankRepo;
            _currentUser = currentUser;
        }

        public Task<PagingResult<QuestionBankItemResponse>> ListAsync(ListQuestionBankRequest request, CancellationToken cancellationToken)
        {
            var callerId = _currentUser.Id;
            var isAdmin = _currentUser.IsAdmin;
            var scope = QuestionBankScopes.Parse(request.Scope, QuestionBankScope.Mine);
            var query = _questionBankRepo.GetScopedQuery(scope, callerId, isAdmin).AsNoTracking();

            if (request.SubjectId.HasValue)
            {
                query = query.Where(bankItem => bankItem.SubjectId == request.SubjectId.Value);
            }

            if (request.TopicId.HasValue)
            {
                query = query.Where(bankItem => bankItem.TopicId == request.TopicId.Value);
            }

            if (request.CognitiveLevel.HasValue)
            {
                query = query.Where(bankItem => bankItem.CognitiveLevel == request.CognitiveLevel.Value);
            }

            if (request.QuestionType.HasValue)
            {
                query = query.Where(bankItem => bankItem.QuestionType == request.QuestionType.Value);
            }

            if (!string.IsNullOrWhiteSpace(request.Tag))
            {
                var tag = request.Tag.Trim();
                query = query.Where(bankItem => bankItem.Tags.Contains(tag));
            }

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var search = request.Search.Trim();
                query = query.Where(bankItem => bankItem.Text.Contains(search));
            }

            return query
                .OrderByDescending(bankItem => bankItem.CreatedAt)
                .ThenBy(bankItem => bankItem.Id)
                .AsSplitQuery()
                .Select(QuestionBankItemResponse.GetSelection())
                .ToPagingResultAsync(request, cancellationToken);
        }

        public async Task<QuestionBankItemResponse> GetByIdAsync(int id, CancellationToken cancellationToken)
        {
            var callerId = _currentUser.Id;
            var isAdmin = _currentUser.IsAdmin;

            return await _questionBankRepo.GetScopedQuery(QuestionBankScope.All, callerId, isAdmin)
                    .Where(item => item.Id == id)
                    .AsNoTracking()
                    .AsSplitQuery()
                    .Select(QuestionBankItemResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Question bank item not found.");
        }

        public async Task<MatrixAvailabilityResponse> GetMatrixAvailabilityAsync(
            MatrixAvailabilityRequest request,
            CancellationToken cancellationToken)
        {
            var callerId = _currentUser.Id;
            var isAdmin = _currentUser.IsAdmin;
            var scope = QuestionBankScopes.Parse(request.Scope, QuestionBankScope.All);

            var query = _questionBankRepo.GetScopedQuery(scope, callerId, isAdmin)
                .AsNoTracking()
                .Where(item => item.SubjectId == request.SubjectId && item.TopicId.HasValue);

            if (request.QuestionType.HasValue)
            {
                var type = request.QuestionType.Value;
                query = query.Where(item => item.QuestionType == type);
            }

            if (request.TopicIds is { Count: > 0 } topicIds)
            {
                query = query.Where(item => topicIds.Contains(item.TopicId!.Value));
            }

            var grouped = await query
                .GroupBy(item => new { TopicId = item.TopicId!.Value, item.CognitiveLevel })
                .Select(group => new
                {
                    group.Key.TopicId,
                    group.Key.CognitiveLevel,
                    Count = group.Count(),
                })
                .OrderBy(row => row.TopicId)
                .ThenBy(row => row.CognitiveLevel)
                .ToListAsync(cancellationToken);

            var cells = grouped
                .Select(row => new MatrixAvailabilityCell(
                    row.TopicId,
                    row.CognitiveLevel.ToString(),
                    row.Count))
                .ToList();

            return new MatrixAvailabilityResponse(
                request.SubjectId,
                scope.ToString(),
                cells,
                cells.Sum(cell => cell.AvailableCount));
        }
    }
}
