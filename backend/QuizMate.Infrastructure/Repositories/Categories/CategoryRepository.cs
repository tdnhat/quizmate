using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Categories.Entities;
using QuizMate.Domain.Categories.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.Categories
{
    public sealed class CategoryRepository
        : Repository<Category>, ICategoryRepository
    {
        public CategoryRepository(IDbFactory dbFactory)
            : base(dbFactory)
        {
        }

        public Task<Category?> FindByIdAsync(int id, CancellationToken cancellationToken) =>
            DbSet.FirstOrDefaultAsync(category => category.Id == id, cancellationToken);

        public Task<bool> SlugExistsAsync(string slug, int? exceptCategoryId, CancellationToken cancellationToken) =>
            DbSet.AnyAsync(category => category.Slug == slug && category.Id != exceptCategoryId, cancellationToken);
    }
}
