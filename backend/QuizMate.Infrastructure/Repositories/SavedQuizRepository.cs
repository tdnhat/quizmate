using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories
{
    public class SavedQuizRepository(IDbFactory dbFactory) : Repository<SavedQuiz>(dbFactory), ISavedQuizRepository
    {
        public Task<bool> IsSavedAsync(int quizId, int userId, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(sq => sq.QuizId == quizId && sq.AppUserId == userId, cancellationToken);

        public Task<SavedQuiz?> FindAsync(int quizId, int userId, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(sq => sq.QuizId == quizId && sq.AppUserId == userId, cancellationToken);

        public Task<(List<T> Items, int TotalCount)> ListQuizzesAsync<T>(int userId, QuizListFilter filter, Expression<Func<Quiz, T>> selection, Expression<Func<Quiz, bool>> scope, CancellationToken cancellationToken) =>
            DbSet.AsNoTracking()
                .Where(sq => sq.AppUserId == userId)
                .Select(sq => sq.Quiz)
                .Where(scope)
                .ListPageAsync(filter, selection, cancellationToken);
    }
}
