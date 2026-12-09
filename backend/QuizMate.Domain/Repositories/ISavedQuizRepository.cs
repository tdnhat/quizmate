using System.Linq.Expressions;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;

namespace QuizMate.Domain.Repositories
{
    public interface ISavedQuizRepository : IRepository<SavedQuiz>
    {
        Task<bool> IsSavedAsync(int quizId, int userId, CancellationToken cancellationToken);

        /// <summary>Loads the user's tracked save of the quiz, or null.</summary>
        Task<SavedQuiz?> FindAsync(int quizId, int userId, CancellationToken cancellationToken);

        /// <summary>The quizzes the user saved, filtered, sorted and paged in SQL.</summary>
        Task<(List<T> Items, int TotalCount)> ListQuizzesAsync<T>(int userId, QuizListFilter filter, Expression<Func<Quiz, T>> selection, Expression<Func<Quiz, bool>> scope, CancellationToken cancellationToken);
    }
}
