using System.Linq.Expressions;
using System.Text.Json.Serialization;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Contracts.Results.Responses
{
    /// <summary>A row of a result list: the totals without the quiz content or the answers.</summary>
    public sealed class ResultSummaryResponse
    {
        public int Id { get; set; }
        public int QuizId { get; set; }

        /// <summary>The title of the version the attempt was graded against.</summary>
        public string QuizTitle { get; set; } = string.Empty;
        public int UserId { get; set; }

        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
        public string? StudentDisplayName { get; set; }
        public string Source { get; set; } = string.Empty;
        public int? RetryOfResultId { get; set; }
        public bool CanRetryMissed => Source == nameof(ResultSource.Solo)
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
        [JsonIgnore]
        public QuizMate.Domain.Quizzes.Entities.ExamSettings? ExamSettings { get; set; }
        public bool ScoreOnly { get; set; }
        public bool AnswersRevealed { get; set; } = true;

        private static readonly Expression<Func<Result, ResultSummaryResponse>> Selection = CreateSelection(false);
        private static readonly Expression<Func<Result, ResultSummaryResponse>> AdminSelection = CreateSelection(true);

        public static Expression<Func<Result, ResultSummaryResponse>> GetSelection(bool includeStudentName = false)
            => includeStudentName ? AdminSelection : Selection;

        private static Expression<Func<Result, ResultSummaryResponse>> CreateSelection(bool includeStudentName)
            => result => new ResultSummaryResponse
            {
                Id = result.Id,
                QuizId = result.QuizId,
                QuizTitle = result.Publication.Title,
                ExamSettings = result.Publication.ExamSettings,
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
                AnswersRevealed = true,
            };

        /// <summary>Totals change with each answer, so comparing attempts would reveal which answers are correct.</summary>
        public void HideTotals()
        {
            AnswersRevealed = false;
            Score = 0m;
            CorrectAnswersCount = 0;
            IncorrectAnswersCount = 0;
            IsPassed = false;
            PassRate = 0d;
        }
    }
}
