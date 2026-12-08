using System.Linq.Expressions;
using QuizMate.Domain.Entities;

namespace QuizMate.Domain.Repositories
{
    /// <summary>Category queries. Reads project with <c>selection</c> so EF loads only the columns the response needs.</summary>
    public interface ICategoryRepository
    {
        Task<List<T>> ListAsync<T>(Expression<Func<Category, T>> selection, CategoryListing listing, CancellationToken cancellationToken);
        Task<T?> FindByIdAsync<T>(string id, Expression<Func<Category, T>> selection, CancellationToken cancellationToken);
        Task<T?> FindBySlugAsync<T>(string slug, Expression<Func<Category, T>> selection, CancellationToken cancellationToken);

        /// <summary>Loads a tracked category to change it, or null.</summary>
        Task<Category?> GetForUpdateAsync(string id, CancellationToken cancellationToken);

        void Add(Category category);
        void Remove(Category category);
    }

    public enum CategoryListing
    {
        All,
        Featured,
        /// <summary>Most quizzes first.</summary>
        Popular,
        /// <summary>Newest first.</summary>
        RecentlyAdded,
    }
}
