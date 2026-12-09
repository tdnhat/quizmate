using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Repositories
{
    public interface ISavedQuizRepository : IRepository<SavedQuiz>
    {
        Task<bool> IsSavedAsync(int quizId, int userId, CancellationToken cancellationToken);

        Task<SavedQuiz?> FindAsync(int quizId, int userId, CancellationToken cancellationToken);
    }
}
