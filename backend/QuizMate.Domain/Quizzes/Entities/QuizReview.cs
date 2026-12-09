using QuizMate.Domain.Common;
using QuizMate.Domain.Account.Entities;

namespace QuizMate.Domain.Quizzes.Entities
{
    /// <summary>A user's rating of a quiz, with an optional comment. A user reviews a quiz at most once.</summary>
    public partial class QuizReview : FullAuditEntity, IAggregateRoot
    {
        public const int MinRating = 1;
        public const int MaxRating = 5;
        public const int CommentMaxLength = 1000;

        // EF Core and lazy-loading proxies materialize entities through this constructor.
        protected QuizReview()
        {
        }

        public int QuizId { get; private set; }
        public int AuthorId { get; private set; }
        public int Rating { get; private set; }
        public string? Comment { get; private set; }

        /// <summary>Loaded only by read projections.</summary>
        public virtual AppUser Author { get; protected set; } = null!;
    }
}
