using System.Linq.Expressions;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;

namespace QuizMate.Domain.Repositories
{
    public interface IQuizRepository : IRepository<Quiz>
    {
        /// <summary>Quizzes filtered, sorted and paged in SQL; only <paramref name="ownerId"/>'s when given.</summary>
        Task<(List<T> Items, int TotalCount)> ListAsync<T>(int? ownerId, QuizListFilter filter, Expression<Func<Quiz, T>> selection, CancellationToken cancellationToken);
        Task<List<T>> ListByIdsAsync<T>(IReadOnlyCollection<int> ids, Expression<Func<Quiz, T>> selection, CancellationToken cancellationToken);
        Task<T?> FindByIdAsync<T>(int id, Expression<Func<Quiz, T>> selection, CancellationToken cancellationToken, Expression<Func<Quiz, bool>>? scope = null);
        Task<T?> FindBySlugAsync<T>(string slug, Expression<Func<Quiz, T>> selection, CancellationToken cancellationToken, Expression<Func<Quiz, bool>>? scope = null);
        Task<bool> ExistsAsync(int id, CancellationToken cancellationToken, Expression<Func<Quiz, bool>>? scope = null);
        Task<bool> SlugExistsAsync(string slug, int? exceptQuizId, CancellationToken cancellationToken);

        /// <summary>Whether a quiz or question of another user references the stored image <paramref name="publicId"/>.</summary>
        Task<bool> IsImageUsedByOtherUserAsync(string publicId, int userId, CancellationToken cancellationToken);

        /// <summary>Loads a tracked quiz with its questions and answers, or null.</summary>
        Task<Quiz?> GetWithQuestionsAsync(int id, CancellationToken cancellationToken, Expression<Func<Quiz, bool>>? scope = null);

        /// <summary>Increments the completion count in the current database transaction and returns the rows affected.</summary>
        Task<int> IncrementCompletionsAsync(int quizId, CancellationToken cancellationToken);

        /// <summary>
        /// Loads a tracked quiz and locks its row until the current transaction ends, or returns null.
        /// Concurrent writers of the quiz wait, so reads that follow see their committed changes.
        /// </summary>
        Task<Quiz?> LockForUpdateAsync(int id, CancellationToken cancellationToken);

        /// <summary>Marks the quiz and everything that references it (results, saves, live sessions) for deletion.</summary>
        Task RemoveWithDependentsAsync(int id, CancellationToken cancellationToken);
    }
}
