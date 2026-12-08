using System.Linq.Expressions;
using QuizMate.Domain.Entities;

namespace QuizMate.Domain.Repositories
{
    public interface ISavedQuizRepository
    {
        Task<bool> IsSavedAsync(string quizId, string userId, CancellationToken cancellationToken);

        /// <summary>Loads the user's tracked save of the quiz, or null.</summary>
        Task<SavedQuiz?> FindAsync(string quizId, string userId, CancellationToken cancellationToken);

        /// <summary>The quizzes the user saved, filtered, sorted and paged in SQL.</summary>
        Task<List<T>> ListQuizzesAsync<T>(string userId, QuizListFilter filter, Expression<Func<Quiz, T>> selection, CancellationToken cancellationToken);

        void Add(SavedQuiz savedQuiz);
        void Remove(SavedQuiz savedQuiz);
    }
}
