using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Quizzes.Entities
{
    public class SavedQuiz : Entity, IAggregateRoot
    {
        protected SavedQuiz()
        {
        }

        public int UserId { get; private set; }
        public int QuizId { get; private set; }

        public virtual AppUser User { get; protected set; } = null!;
        public virtual Quiz Quiz { get; protected set; } = null!;

        public static SavedQuiz Create(int quizId, int userId) => new()
        {
            QuizId = quizId,
            UserId = userId,
        };
    }
}
