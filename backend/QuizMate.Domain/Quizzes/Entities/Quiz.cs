using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Categories.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class Quiz : AuditEntity, IAggregateRoot
    {
        public const int TitleMaxLength = 200;
        public const int MinPassingScore = 0;
        public const int MaxPassingScore = 100;

        public static readonly IReadOnlyList<string> Difficulties = ["Beginner", "Intermediate", "Advanced"];

        protected Quiz()
        {
        }

        public string Title { get; private set; } = string.Empty;
        public string? Description { get; private set; }
        public int AppUserId { get; private set; }
        public int CategoryId { get; private set; }
        public string Slug { get; private set; } = string.Empty;
        public string? Thumbnail { get; private set; }
        public int? TimeMinutes { get; private set; }
        public int QuestionCount { get; private set; }
        public double Rating { get; private set; }
        public int Completions { get; private set; }
        public string Difficulty { get; private set; } = "Beginner";
        public int PassingScore { get; private set; }
        public bool IsPublic { get; private set; } = true;
        public List<string> Tags { get; private set; } = [];

        public virtual AppUser AppUser { get; protected set; } = null!;
        public virtual Category Category { get; protected set; } = null!;
        public virtual List<Question> Questions { get; protected set; } = [];
        public virtual List<Result> Results { get; protected set; } = [];
    }
}
