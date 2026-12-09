using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Results.Entities
{
    public partial class Result : Entity, IAggregateRoot
    {
        protected Result()
        {
        }

        public int AppUserId { get; private set; }
        public int QuizId { get; private set; }
        public int Score { get; private set; }
        public int MaxScore { get; private set; }
        public int CorrectAnswersCount { get; private set; }
        public int IncorrectAnswersCount { get; private set; }
        public int UnansweredCount { get; private set; }
        public DateTime AttemptedAt { get; private set; }
        public int TimeTaken { get; private set; } // Seconds
        public bool IsPassed { get; private set; }
        public double PassRate { get; private set; }

        public virtual AppUser AppUser { get; protected set; } = null!;
        public virtual Quiz Quiz { get; protected set; } = null!;
        public virtual List<ResultAnswer> ResultAnswers { get; protected set; } = [];
    }
}
