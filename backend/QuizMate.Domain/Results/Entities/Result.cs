using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Results.Entities
{
    public partial class Result : Entity, IAggregateRoot
    {
        protected Result()
        {
        }

        public int UserId { get; private set; }
        public int QuizId { get; private set; }
        public int PublishedId { get; private set; }
        public ResultSource Source { get; private set; } = ResultSource.Solo;
        public int? RetryOfResultId { get; private set; }
        public int? AssignmentId { get; private set; }
        public bool AnalyticsProcessed { get; private set; }
        public decimal Score { get; private set; }
        public decimal MaxScore { get; private set; }
        public int CorrectAnswersCount { get; private set; }
        public int IncorrectAnswersCount { get; private set; }
        public int UnansweredCount { get; private set; }
        public DateTime AttemptedAt { get; private set; }
        public int TimeTaken { get; private set; } // Seconds
        public bool IsPassed { get; private set; }
        public string? TeacherFeedback { get; private set; }
        public DateTime? FeedbackUpdatedAt { get; private set; }
        public double PassRate => MaxScore > 0 ? (double)(Score / MaxScore) : 0;

        public virtual AppUser User { get; protected set; } = null!;
        public virtual Quiz Quiz { get; protected set; } = null!;
        public virtual Quiz Publication { get; protected set; } = null!;
        public virtual List<ResultAnswer> ResultAnswers { get; protected set; } = [];
    }
}
