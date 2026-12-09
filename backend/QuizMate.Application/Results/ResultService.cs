using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Quizzes;
using QuizMate.Contracts.Result;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Results
{
    /// <summary>Quiz attempts: grading a submission and reading results (owner or admin).</summary>
    internal sealed class ResultService : IResultService
    {
        private readonly IResultRepository _results;
        private readonly IQuizRepository _quizzes;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly QuizCompletedHandler _quizCompletedHandler;
        private readonly TimeProvider _timeProvider;

        public ResultService(IResultRepository results
            , IQuizRepository quizzes
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , QuizCompletedHandler quizCompletedHandler
            , TimeProvider timeProvider)
        {
            _results = results;
            _quizzes = quizzes;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _quizCompletedHandler = quizCompletedHandler;
            _timeProvider = timeProvider;
        }

        public Task<List<ResultResponse>> ListAllAsync(CancellationToken cancellationToken)
        {
            if (!_currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only administrators can list every result.");
            }

            return _results.GetQuery()
                .AsNoTracking()
                .AsSplitQuery()
                .Select(ResultResponse.GetSelection())
                .ToListAsync(cancellationToken);
        }

        public Task<List<ResultResponse>> ListMineAsync(CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            return _results.GetQuery()
                .AsNoTracking()
                .AsSplitQuery()
                .Where(r => r.AppUserId == userId)
                .Select(ResultResponse.GetSelection())
                .ToListAsync(cancellationToken);
        }

        public async Task<ResultResponse> GetByIdAsync(int id, CancellationToken cancellationToken)
        {
            var callerId = _currentUser.Id;
            var query = _results.GetQuery()
                .AsNoTracking()
                .AsSplitQuery()
                .Where(r => r.Id == id);
            if (!_currentUser.IsAdmin)
            {
                query = query.Where(r => r.AppUserId == callerId);
            }

            var result = await query.Select(ResultResponse.GetSelection()).FirstOrDefaultAsync(cancellationToken);
            if (result != null)
            {
                return result;
            }

            if (!_currentUser.IsAdmin && await _results.AnyAsync(r => r.Id == id, cancellationToken))
            {
                throw new ForbiddenException("You can only read your own results.");
            }
            throw NotFoundException.For(nameof(Result), id);
        }

        /// <summary>Grades the current user's answers on the server and counts the attempt on the quiz.</summary>
        public async Task<ResultResponse> SubmitAsync(CreateResultRequestDto request, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            var quiz = await _quizzes.GetWithQuestionsAsync(request.QuizId, cancellationToken, QuizAccess.CanRead(_currentUser))
                ?? throw NotFoundException.For(nameof(Quiz), request.QuizId);

            var answers = (request.ResultAnswers ?? []).Select(a => (a.QuestionId, a.AnswerId));
            var (result, completed) = Result.Submit(quiz, userId, request.TimeTaken, answers, _timeProvider.GetUtcNow().UtcDateTime);

            await _unitOfWork.ExecuteTransactionAsync(async ct =>
            {
                _results.Add(result);
                await _unitOfWork.SaveChangesAsync(ct);
                await _quizCompletedHandler.HandleAsync(completed, ct);
            }, cancellationToken: cancellationToken);
            return await GetByIdAsync(result.Id, cancellationToken);
        }
    }
}
