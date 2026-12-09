using QuizMate.Domain.Categories.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class Quiz : AuditEntity, IAggregateRoot
    {
        protected Quiz()
        {
        }

        public const int TitleMaxLength = 200;
        public const int MinPassingScore = 0;
        public const int MaxPassingScore = 100;

        /// <summary>The difficulty levels the quiz form offers; the database accepts only these.</summary>
        public static readonly IReadOnlyList<string> Difficulties = ["Beginner", "Intermediate", "Advanced"];

        public string Title { get; private set; } = string.Empty;
        public string? Description { get; private set; }
        public int AppUserId { get; private set; } // Owner of the quiz
        public int CategoryId { get; private set; }
        public string Slug { get; private set; } = string.Empty;
        public string? Thumbnail { get; private set; }
        public int? TimeMinutes { get; private set; }
        public int QuestionCount { get; private set; }
        /// <summary>The mean rating of the quiz's reviews, or 0 when it has none.</summary>
        public double Rating { get; private set; } = 0;
        public int Completions { get; private set; }
        public string Difficulty { get; private set; } = "Beginner";
        public int PassingScore { get; private set; } = 0;
        public bool IsPublic { get; private set; } = true;
        public List<string> Tags { get; private set; } = new List<string>();

        public virtual AppUser AppUser { get; protected set; } = null!;
        public virtual Category Category { get; protected set; } = null!;
        public virtual List<Question> Questions { get; protected set; } = new List<Question>();
        public virtual List<Result> Results { get; protected set; } = new List<Result>();
    }
}
