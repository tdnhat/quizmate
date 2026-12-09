using QuizMate.Domain.Common;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Results.Entities
{
    /// <summary>A user's graded solo attempt of a quiz.</summary>
    public partial class Result : Entity, IAggregateRoot
    {
        protected Result()
        {
        }

        public int AppUserId { get; private set; } // User who took the quiz
        public int QuizId { get; private set; } // Quiz that was taken
        public int Score { get; private set; }
        public int MaxScore { get; private set; }
        public int CorrectAnswersCount { get; private set; } = 0;
        public int IncorrectAnswersCount { get; private set; } = 0;
        public int UnansweredCount { get; private set; } = 0;
        public DateTime AttemptedAt { get; private set; }
        public int TimeTaken { get; private set; } // in seconds
        public bool IsPassed { get; private set; } = false;
        public double PassRate { get; private set; } = 0;

        public virtual AppUser AppUser { get; protected set; } = null!;
        public virtual Quiz Quiz { get; protected set; } = null!;
        public virtual List<ResultAnswer> ResultAnswers { get; protected set; } = new List<ResultAnswer>();
    }
}
