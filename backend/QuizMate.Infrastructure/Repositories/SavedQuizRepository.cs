using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories
{
    public class SavedQuizRepository(ApplicationDbContext context) : ISavedQuizRepository
    {
        public Task<bool> IsSavedAsync(int quizId, int userId, CancellationToken cancellationToken) =>
            context.SavedQuizzes.AnyAsync(sq => sq.QuizId == quizId && sq.AppUserId == userId, cancellationToken);

        public Task<SavedQuiz?> FindAsync(int quizId, int userId, CancellationToken cancellationToken) =>
            context.SavedQuizzes.FirstOrDefaultAsync(sq => sq.QuizId == quizId && sq.AppUserId == userId, cancellationToken);

        public Task<List<T>> ListQuizzesAsync<T>(int userId, QuizListFilter filter, Expression<Func<Quiz, T>> selection, Expression<Func<Quiz, bool>> scope, CancellationToken cancellationToken) =>
            context.SavedQuizzes.AsNoTracking()
                .Where(sq => sq.AppUserId == userId)
                .Select(sq => sq.Quiz)
                .Where(scope)
                .Apply(filter)
                .Select(selection)
                .ToListAsync(cancellationToken);

        public void Add(SavedQuiz savedQuiz) => context.SavedQuizzes.Add(savedQuiz);

        public void Remove(SavedQuiz savedQuiz) => context.SavedQuizzes.Remove(savedQuiz);
    }
}
