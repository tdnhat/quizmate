using System.Linq.Expressions;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Quizzes;
using QuizMate.Contracts.Quiz;
using QuizMate.Contracts.Result;
using QuizMate.Contracts.ResultAnswer;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Results
{
    /// <summary>Quiz attempts: grading a submission and reading results (owner or admin).</summary>
    internal sealed class ResultService(
        IResultRepository results,
        IQuizRepository quizzes,
        IUnitOfWork unitOfWork,
        ICurrentUser currentUser,
        QuizCompletedHandler quizCompletedHandler) : IFeatureService
    {
        /// <summary>
        /// The result without its quiz: <see cref="ResultDto.Quiz"/> holds only the id until
        /// <see cref="AttachQuizzesAsync"/> loads the quizzes in one query.
        /// </summary>
        private static readonly Expression<Func<Result, ResultDto>> ToDto = r => new ResultDto
        {
            Id = r.Id,
            Quiz = new QuizDto { Id = r.QuizId },
            AppUserId = r.AppUserId,
            Score = r.Score,
            MaxScore = r.MaxScore,
            CorrectAnswersCount = r.CorrectAnswersCount,
            IncorrectAnswersCount = r.IncorrectAnswersCount,
            UnansweredCount = r.UnansweredCount,
            IsPassed = r.IsPassed,
            PassRate = r.PassRate,
            AttemptedAt = r.AttemptedAt,
            TimeTaken = r.TimeTaken,
            ResultAnswers = r.ResultAnswers.Select(ra => new ResultAnswerDto
            {
                Id = ra.Id,
                ResultId = ra.ResultId,
                QuestionId = ra.QuestionId,
                AnswerId = ra.AnswerId,
                IsCorrect = ra.IsCorrect,
                EarnedPoints = ra.EarnedPoints,
            }).ToList(),
        };

        public async Task<List<ResultDto>> ListAllAsync(CancellationToken cancellationToken)
        {
            if (!currentUser.IsAdmin)
            {
                throw new ForbiddenException("Only administrators can list every result.");
            }
            return await AttachQuizzesAsync(await results.ListAsync(null, ToDto, cancellationToken), cancellationToken);
        }

        public async Task<List<ResultDto>> ListMineAsync(CancellationToken cancellationToken) =>
            await AttachQuizzesAsync(await results.ListAsync(currentUser.Id, ToDto, cancellationToken), cancellationToken);

        public async Task<ResultDto> GetByIdAsync(int id, CancellationToken cancellationToken)
        {
            var callerId = currentUser.Id;
            int? ownerId = currentUser.IsAdmin ? null : callerId;
            var result = await results.FindByIdAsync(id, ownerId, ToDto, cancellationToken);
            if (result != null)
            {
                return (await AttachQuizzesAsync([result], cancellationToken))[0];
            }

            if (ownerId != null && await results.ExistsAsync(id, cancellationToken))
            {
                throw new ForbiddenException("You can only read your own results.");
            }
            throw NotFoundException.For(nameof(Result), id);
        }

        /// <summary>Grades the current user's answers on the server and counts the attempt on the quiz.</summary>
        public async Task<ResultDto> SubmitAsync(CreateResultRequestDto request, CancellationToken cancellationToken)
        {
            var userId = currentUser.Id;
            var quiz = await quizzes.GetWithQuestionsAsync(request.QuizId, cancellationToken, QuizAccess.CanRead(currentUser))
                ?? throw NotFoundException.For(nameof(Quiz), request.QuizId);

            var answers = (request.ResultAnswers ?? []).Select(a => (a.QuestionId, a.AnswerId));
            var (result, completed) = Result.Submit(quiz, userId, request.TimeTaken, answers);

            await unitOfWork.ExecuteTransactionAsync(async ct =>
            {
                results.Add(result);
                await unitOfWork.SaveChangesAsync(ct);
                await quizCompletedHandler.HandleAsync(completed, ct);
            }, cancellationToken: cancellationToken);
            return await GetByIdAsync(result.Id, cancellationToken);
        }

        private async Task<List<ResultDto>> AttachQuizzesAsync(List<ResultDto> resultDtos, CancellationToken cancellationToken)
        {
            var quizIds = resultDtos.Select(r => r.Quiz.Id).Distinct().ToList();
            if (quizIds.Count == 0)
            {
                return resultDtos;
            }

            var quizzesById = (await quizzes.ListByIdsAsync(quizIds, QuizProjections.ToDto, cancellationToken))
                .ToDictionary(q => q.Id);
            foreach (var result in resultDtos)
            {
                result.Quiz = quizzesById[result.Quiz.Id];
            }
            return resultDtos;
        }
    }
}
