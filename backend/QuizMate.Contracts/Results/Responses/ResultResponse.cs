using System.Linq.Expressions;
using System.Text.Json.Serialization;
using QuizMate.Contracts.Quizzes.Responses;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Contracts.Results.Responses
{
    public sealed class ResultResponse
    {
        public int Id { get; set; }
        public QuizResponse Quiz { get; set; } = null!;
        public int UserId { get; set; }

        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
        public string? StudentDisplayName { get; set; }
        public string Source { get; set; } = string.Empty;
        public int? RetryOfResultId { get; set; }
        public int? AttemptsUsed { get; set; }
        public int? AttemptLimit { get; set; }
        public bool CanRetake { get; set; }
        public bool CanRetryMissed => CanRetake && Source == nameof(ResultSource.Solo)
            && AnswersRevealed && !AssignmentId.HasValue && IncorrectAnswersCount > 0;
        public int? AssignmentId { get; set; }
        public decimal Score { get; set; }
        public decimal MaxScore { get; set; }
        public int CorrectAnswersCount { get; set; }
        public int IncorrectAnswersCount { get; set; }
        public int UnansweredCount { get; set; }
        public bool IsPassed { get; set; }
        public double PassRate { get; set; }
        public DateTime AttemptedAt { get; set; }
        public int TimeTaken { get; set; }
        public string? TeacherFeedback { get; set; }
        public DateTime? FeedbackUpdatedAt { get; set; }
        public bool ScoreOnly { get; set; }
        public bool AttemptOrderKnown { get; set; }
        public bool AnswersRevealed { get; set; } = true;
        public List<ResultAnswerResponse> ResultAnswers { get; set; } = [];

        private static readonly Expression<Func<Result, ResultResponse>> Selection = CreateSelection(false);
        private static readonly Expression<Func<Result, ResultResponse>> AdminSelection = CreateSelection(true);

        public static Expression<Func<Result, ResultResponse>> GetSelection(bool includeStudentName = false)
            => includeStudentName ? AdminSelection : Selection;

        private static Expression<Func<Result, ResultResponse>> CreateSelection(bool includeStudentName)
        {
            Expression<Func<Result, QuizResponse, ResultResponse>> resultSelection = (result, quiz) => new ResultResponse
            {
                Id = result.Id,
                Quiz = quiz,
                UserId = result.UserId,
                StudentDisplayName = includeStudentName ? result.User.DisplayName : null,
                Source = result.Source.ToString(),
                RetryOfResultId = result.RetryOfResultId,
                AssignmentId = result.AssignmentId,
                Score = result.Score,
                MaxScore = result.MaxScore,
                CorrectAnswersCount = result.CorrectAnswersCount,
                IncorrectAnswersCount = result.IncorrectAnswersCount,
                UnansweredCount = result.UnansweredCount,
                IsPassed = result.IsPassed,
                PassRate = result.MaxScore > 0 ? (double)(result.Score / result.MaxScore) : 0,
                AttemptedAt = result.AttemptedAt,
                TimeTaken = result.TimeTaken,
                TeacherFeedback = result.TeacherFeedback,
                FeedbackUpdatedAt = result.FeedbackUpdatedAt,
                AnswersRevealed = true,
                ResultAnswers = result.ResultAnswers.Select(answer => new ResultAnswerResponse
                {
                    Id = answer.Id,
                    ResultId = answer.ResultId,
                    QuestionId = answer.QuestionId,
                    AnswerId = answer.AnswerId,
                    SubmittedPayload = answer.SubmittedPayload,
                    IsCorrect = answer.IsCorrect,
                    EarnedPoints = answer.EarnedPoints,
                }).ToList(),
            };

            var parameter = Expression.Parameter(typeof(Result), "r");
            // A result shows the quiz as it was published when the attempt was graded.
            var quizNavigation = Expression.Property(parameter, nameof(Result.Quiz));
            var publication = Expression.Property(parameter, nameof(Result.Publication));
            var quiz = Expression.Invoke(QuizResponse.ContentSelection, quizNavigation, publication, Expression.Constant(0u));

            // EF can inline these lambda invocations when translating the query.
            return Expression.Lambda<Func<Result, ResultResponse>>(
                Expression.Invoke(resultSelection, parameter, quiz), parameter);
        }
    }

    public sealed class ResultAnswerResponse
    {
        public int Id { get; set; }
        public int ResultId { get; set; }
        public int QuestionId { get; set; }
        public int? AnswerId { get; set; }
        public string SubmittedPayload { get; set; } = "{}";
        public bool? IsCorrect { get; set; }
        public decimal? EarnedPoints { get; set; }
    }
}
