using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Quizzes.Entities
{
    public class SavedQuiz : Entity, IAggregateRoot
    {
        protected SavedQuiz()
        {
        }

        public int AppUserId { get; private set; }
        public int QuizId { get; private set; }

        public virtual AppUser AppUser { get; protected set; } = null!;
        public virtual Quiz Quiz { get; protected set; } = null!;

        public static SavedQuiz Create(int quizId, int userId) => new()
        {
            QuizId = quizId,
            AppUserId = userId,
        };
    }
}
