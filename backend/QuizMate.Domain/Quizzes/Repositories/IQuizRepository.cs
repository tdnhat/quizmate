using System.Linq.Expressions;
using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Quizzes.Repositories
{
    public interface IQuizRepository : IRepository<Quiz>
    {
        Task<bool> SlugExistsAsync(string slug, int? exceptQuizId, CancellationToken cancellationToken);

        Task<bool> IsImageUsedByOtherUserAsync(string publicId, int userId, CancellationToken cancellationToken);

        Task<bool> IsImageInUseAsync(string publicId, CancellationToken cancellationToken);

        /// <summary>Loads the tracked quiz with its questions and answers.</summary>
        Task<Quiz?> GetWithQuestionsAsync(int id, CancellationToken cancellationToken, Expression<Func<Quiz, bool>>? scope = null);

        Task<int> IncrementCompletionsAsync(int quizId, CancellationToken cancellationToken);

        /// <summary>
        /// Loads a tracked quiz and locks its row until the current transaction ends, or returns null.
        /// Concurrent writers of the quiz wait, so reads that follow see their committed changes.
        /// </summary>
        Task<Quiz?> LockForUpdateAsync(int id, CancellationToken cancellationToken);
    }
}
