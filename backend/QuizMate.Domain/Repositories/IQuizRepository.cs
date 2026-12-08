using System.Linq.Expressions;
using QuizMate.Domain.Entities;

namespace QuizMate.Domain.Repositories
{
    public interface IQuizRepository
    {
        /// <summary>Quizzes filtered, sorted and paged in SQL; only <paramref name="ownerId"/>'s when given.</summary>
        Task<List<T>> ListAsync<T>(string? ownerId, QuizListFilter filter, Expression<Func<Quiz, T>> selection, CancellationToken cancellationToken);
        Task<List<T>> ListByCategorySlugAsync<T>(string slug, Expression<Func<Quiz, T>> selection, CancellationToken cancellationToken);
        Task<List<T>> ListByIdsAsync<T>(IReadOnlyCollection<string> ids, Expression<Func<Quiz, T>> selection, CancellationToken cancellationToken);
        Task<T?> FindByIdAsync<T>(string id, Expression<Func<Quiz, T>> selection, CancellationToken cancellationToken);
        Task<T?> FindBySlugAsync<T>(string slug, Expression<Func<Quiz, T>> selection, CancellationToken cancellationToken);
        Task<bool> ExistsAsync(string id, CancellationToken cancellationToken);
        Task<bool> SlugExistsAsync(string slug, string? exceptQuizId, CancellationToken cancellationToken);

        /// <summary>Whether a quiz or question of another user references the stored image <paramref name="publicId"/>.</summary>
        Task<bool> IsImageUsedByOtherUserAsync(string publicId, string userId, CancellationToken cancellationToken);

        /// <summary>Loads a tracked quiz with its questions and answers, or null.</summary>
        Task<Quiz?> GetWithQuestionsAsync(string id, CancellationToken cancellationToken);

        void Add(Quiz quiz);

        /// <summary>Marks the quiz and everything that references it (results, saves, live sessions) for deletion.</summary>
        Task RemoveWithDependentsAsync(string id, CancellationToken cancellationToken);
    }
}
