using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class QuizReview : FullAuditEntity, IAggregateRoot
    {
        public const int MinRating = 1;
        public const int MaxRating = 5;
        public const int CommentMaxLength = 1000;

        protected QuizReview()
        {
        }

        public int QuizId { get; private set; }
        public int AuthorId { get; private set; }
        public int Rating { get; private set; }
        public string? Comment { get; private set; }

        public virtual AppUser Author { get; protected set; } = null!;
    }
}
