using Microsoft.EntityFrameworkCore;
using QuizMate.Contracts.Categories.Responses;
using QuizMate.Domain.Categories.Entities;
using QuizMate.Domain.Categories.Repositories;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Categories.Queries.Categories
{
    /// <summary>Category reads. Anyone can read every category.</summary>
    internal sealed class CategoryQueryService : ICategoryQueryService
    {
        private readonly ICategoryRepository _categoryRepository;

        public CategoryQueryService(ICategoryRepository categoryRepository)
        {
            _categoryRepository = categoryRepository;
        }

        public Task<List<CategoryResponse>> ListAsync(CategoryListing listing, CancellationToken cancellationToken)
        {
            var query = _categoryRepository.GetQuery().AsNoTracking();
            query = listing switch
            {
                CategoryListing.Featured => query.Where(category => category.IsFeatured),
                CategoryListing.Popular => query.OrderByDescending(category => category.Quizzes.Count(quiz => quiz.IsPublic)),
                CategoryListing.RecentlyAdded => query.OrderByDescending(category => category.CreatedAt),
                _ => query,
            };
            return query.Select(CategoryResponse.GetSelection()).ToListAsync(cancellationToken);
        }

        public async Task<CategoryResponse> GetByIdAsync(int id, CancellationToken cancellationToken) =>
            await _categoryRepository.GetQuery(category => category.Id == id)
                    .AsNoTracking()
                    .Select(CategoryResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw NotFoundException.For(nameof(Category), id);

        public async Task<CategoryResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken) =>
            await _categoryRepository.GetQuery(category => category.Slug == slug)
                    .AsNoTracking()
                    .Select(CategoryResponse.GetSelection())
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw NotFoundException.For(nameof(Category), slug);
    }
}
