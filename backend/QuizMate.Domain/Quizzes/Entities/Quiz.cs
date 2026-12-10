using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Categories.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Results.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class Quiz : FullAuditEntity, IAggregateRoot
    {
        public const int TitleMaxLength = 200;
        public const int MinPassingScore = 0;
        public const int MaxPassingScore = 100;

        protected Quiz()
        {
        }

        public string Title { get; private set; } = string.Empty;
        public string? Description { get; private set; }
        public int AppUserId { get; private set; }
        public int CategoryId { get; private set; }
        public string Slug { get; private set; } = string.Empty;
        public string? Thumbnail { get; private set; }
        /// <summary>Null or 0 means no time limit.</summary>
        public int? TimeMinutes { get; private set; }
        public QuizDifficulty Difficulty { get; private set; } = QuizDifficulty.Beginner;
        public int PassingScore { get; private set; }
        public bool IsPublic { get; private set; } = true;
        public QuizStatus Status { get; private set; } = QuizStatus.Draft;
        public List<string> Tags { get; private set; } = [];
        /// <summary>On an authoring quiz: when its current published copy was made.</summary>
        public DateTime? PublishedOn { get; private set; }
        /// <summary>On an authoring quiz: its current published copy. Null until the first publish.</summary>
        public int? PublishedId { get; private set; }
        /// <summary>On a published copy: the authoring quiz it was made from.</summary>
        public int? OriginalQuizId { get; private set; }
        /// <summary>True when the draft differs from the current published copy.</summary>
        public bool HasUnpublishedChanges { get; private set; }
        public uint Version { get; private set; }

        public virtual AppUser AppUser { get; protected set; } = null!;
        public virtual Category Category { get; protected set; } = null!;
        /// <summary>The draft questions of an authoring quiz, or the frozen questions of a published copy.</summary>
        public virtual List<Question> Questions { get; protected set; } = [];
        public virtual Quiz? PublishedQuiz { get; protected set; }
        public virtual Quiz? OriginalQuiz { get; protected set; }
        public virtual List<Result> Results { get; protected set; } = [];
        public virtual List<QuizReview> Reviews { get; protected set; } = [];
    }
}
