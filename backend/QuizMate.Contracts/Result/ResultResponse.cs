using System.Linq.Expressions;
using QuizMate.Contracts.Quiz;
using QuizMate.Contracts.ResultAnswer;
using ResultEntity = QuizMate.Domain.Entities.Result;

namespace QuizMate.Contracts.Result
{
    public class ResultResponse
    {
        public int Id { get; set; }
        public QuizResponse Quiz { get; set; } = null!;
        public int AppUserId { get; set; }
        public int Score { get; set; }
        public int MaxScore { get; set; }
        public int CorrectAnswersCount { get; set; }
        public int IncorrectAnswersCount { get; set; }
        public int UnansweredCount { get; set; }
        public bool IsPassed { get; set; }
        public double PassRate { get; set; }
        public DateTime AttemptedAt { get; set; }
        public int TimeTaken { get; set; }
        public List<ResultAnswerDto> ResultAnswers { get; set; } = [];

        private static readonly Expression<Func<ResultEntity, ResultResponse>> Selection = CreateSelection();

        public static Expression<Func<ResultEntity, ResultResponse>> GetSelection() => Selection;

        private static Expression<Func<ResultEntity, ResultResponse>> CreateSelection()
        {
            Expression<Func<ResultEntity, QuizResponse, ResultResponse>> resultSelection = (result, quiz) => new ResultResponse
            {
                Id = result.Id,
                Quiz = quiz,
                AppUserId = result.AppUserId,
                Score = result.Score,
                MaxScore = result.MaxScore,
                CorrectAnswersCount = result.CorrectAnswersCount,
                IncorrectAnswersCount = result.IncorrectAnswersCount,
                UnansweredCount = result.UnansweredCount,
                IsPassed = result.IsPassed,
                PassRate = result.PassRate,
                AttemptedAt = result.AttemptedAt,
                TimeTaken = result.TimeTaken,
                ResultAnswers = result.ResultAnswers.Select(answer => new ResultAnswerDto
                {
                    Id = answer.Id,
                    ResultId = answer.ResultId,
                    QuestionId = answer.QuestionId,
                    AnswerId = answer.AnswerId,
                    IsCorrect = answer.IsCorrect,
                    EarnedPoints = answer.EarnedPoints,
                }).ToList(),
            };

            var resultParameter = resultSelection.Parameters[0];
            var quizNavigation = Expression.Property(resultParameter, nameof(ResultEntity.Quiz));
            var quiz = Expression.Invoke(QuizResponse.GetSelection(), quizNavigation);

            // EF can inline these lambda invocations when translating the query.
            return Expression.Lambda<Func<ResultEntity, ResultResponse>>(
                Expression.Invoke(resultSelection, resultParameter, quiz), resultParameter);
        }
    }
}
