using System.Linq.Expressions;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Contracts.Results.Responses
{
    /// <summary>A graded attempt with its quiz and answers, as returned by every result read and by submit.</summary>
    public sealed class ResultResponse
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
        public List<ResultAnswerResponse> ResultAnswers { get; set; } = [];

        private static readonly Expression<Func<Result, ResultResponse>> Selection = CreateSelection();

        public static Expression<Func<Result, ResultResponse>> GetSelection() => Selection;

        private static Expression<Func<Result, ResultResponse>> CreateSelection()
        {
            Expression<Func<Result, QuizResponse, ResultResponse>> resultSelection = (result, quiz) => new ResultResponse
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
                ResultAnswers = result.ResultAnswers.Select(answer => new ResultAnswerResponse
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
            var quizNavigation = Expression.Property(resultParameter, nameof(Result.Quiz));
            var quiz = Expression.Invoke(QuizResponse.GetSelection(), quizNavigation);

            // EF can inline these lambda invocations when translating the query.
            return Expression.Lambda<Func<Result, ResultResponse>>(
                Expression.Invoke(resultSelection, resultParameter, quiz), resultParameter);
        }
    }

    public sealed class ResultAnswerResponse
    {
        public int Id { get; set; }
        public int ResultId { get; set; }
        public int QuestionId { get; set; }
        public int AnswerId { get; set; }
        public bool IsCorrect { get; set; }
        public int EarnedPoints { get; set; }
    }
}
