using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories
{
    public class CategoryRepository(ApplicationDbContext context) : ICategoryRepository
    {
        public Task<List<T>> ListAsync<T>(Expression<Func<Category, T>> selection, CategoryListing listing, CancellationToken cancellationToken)
        {
            var categories = context.Categories.AsNoTracking();
            categories = listing switch
            {
                CategoryListing.Featured => categories.Where(c => c.IsFeatured),
                CategoryListing.Popular => categories.OrderByDescending(c => c.Quizzes.Count(q => q.IsPublic)),
                CategoryListing.RecentlyAdded => categories.OrderByDescending(c => c.CreatedAt),
                _ => categories,
            };
            return categories.Select(selection).ToListAsync(cancellationToken);
        }

        public Task<T?> FindByIdAsync<T>(int id, Expression<Func<Category, T>> selection, CancellationToken cancellationToken) =>
            context.Categories.AsNoTracking().Where(c => c.Id == id).Select(selection).FirstOrDefaultAsync(cancellationToken);

        public Task<T?> FindBySlugAsync<T>(string slug, Expression<Func<Category, T>> selection, CancellationToken cancellationToken) =>
            context.Categories.AsNoTracking().Where(c => c.Slug == slug).Select(selection).FirstOrDefaultAsync(cancellationToken);

        public Task<Category?> GetForUpdateAsync(int id, CancellationToken cancellationToken) =>
            context.Categories.FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

        public void Add(Category category) => context.Categories.Add(category);

        public void Remove(Category category) => context.Categories.Remove(category);
    }
}
