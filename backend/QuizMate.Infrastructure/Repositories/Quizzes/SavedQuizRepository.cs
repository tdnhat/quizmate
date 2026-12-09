using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Quizzes
{
    public sealed class SavedQuizRepository
        : Repository<SavedQuiz>, ISavedQuizRepository
    {
        public SavedQuizRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<bool> IsSavedAsync(int quizId, int userId, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(save => save.QuizId == quizId && save.AppUserId == userId, cancellationToken);

        public Task<SavedQuiz?> FindAsync(int quizId, int userId, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(save => save.QuizId == quizId && save.AppUserId == userId, cancellationToken);
    }
}
