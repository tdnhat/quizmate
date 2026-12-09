using QuizMate.Domain.Categories.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Categories.Repositories
{
    public interface ICategoryRepository : IRepository<Category>
    {
        Task<Category?> FindByIdAsync(int id, CancellationToken cancellationToken);

        Task<bool> SlugExistsAsync(string slug, int? exceptCategoryId, CancellationToken cancellationToken);
    }
}
