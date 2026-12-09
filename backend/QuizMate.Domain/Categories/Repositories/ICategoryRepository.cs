using QuizMate.Domain.Categories.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Categories.Repositories
{
    public interface ICategoryRepository : IRepository<Category>
    {
        /// <summary>Loads a tracked category to change it, or null.</summary>
        Task<Category?> FindByIdAsync(int id, CancellationToken cancellationToken);

        /// <summary>Whether a category other than <paramref name="exceptCategoryId"/> uses <paramref name="slug"/>.</summary>
        Task<bool> SlugExistsAsync(string slug, int? exceptCategoryId, CancellationToken cancellationToken);
    }
}
