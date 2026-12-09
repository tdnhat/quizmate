using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories
{
    public class SavedQuizRepository : Repository<SavedQuiz>, ISavedQuizRepository
    {
        public SavedQuizRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<bool> IsSavedAsync(int quizId, int userId, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(sq => sq.QuizId == quizId && sq.AppUserId == userId, cancellationToken);

        public Task<SavedQuiz?> FindAsync(int quizId, int userId, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(sq => sq.QuizId == quizId && sq.AppUserId == userId, cancellationToken);
    }
}
