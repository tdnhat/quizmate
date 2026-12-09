using QuizMate.Domain.Common;
using QuizMate.Domain.Account.Entities;

namespace QuizMate.Domain.Quizzes.Entities
{
    /// <summary>A quiz a user bookmarked to take later.</summary>
    public partial class SavedQuiz : Entity, IAggregateRoot
    {
        // EF Core and lazy-loading proxies materialize entities through this constructor.
        protected SavedQuiz()
        {
        }

        public int AppUserId { get; private set; }
        public int QuizId { get; private set; }

        public virtual AppUser AppUser { get; protected set; } = null!;
        public virtual Quiz Quiz { get; protected set; } = null!;
    }
}
