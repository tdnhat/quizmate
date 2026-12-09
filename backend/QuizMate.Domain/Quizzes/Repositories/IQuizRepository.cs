using System.Linq.Expressions;
using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Repositories
{
    public interface IQuizRepository : IRepository<Quiz>
    {
        Task<bool> SlugExistsAsync(string slug, int? exceptQuizId, CancellationToken cancellationToken);

        /// <summary>Whether a quiz or question of another user references the stored image <paramref name="publicId"/>.</summary>
        Task<bool> IsImageUsedByOtherUserAsync(string publicId, int userId, CancellationToken cancellationToken);

        /// <summary>Whether any quiz or question still references the stored image <paramref name="publicId"/>.</summary>
        Task<bool> IsImageInUseAsync(string publicId, CancellationToken cancellationToken);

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
