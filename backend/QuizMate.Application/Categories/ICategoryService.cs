using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Category;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Categories
{
    internal interface ICategoryService : IFeatureService
    {
        Task<List<CategoryResponse>> ListAsync(CategoryListing listing, CancellationToken cancellationToken);

        Task<CategoryResponse> GetByIdAsync(int id, CancellationToken cancellationToken);

        Task<CategoryResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken);

        Task<CategoryResponse> CreateAsync(CreateCategoryRequestDto request, CancellationToken cancellationToken);

        Task<CategoryResponse> UpdateAsync(int id, UpdateCategoryRequestDto request, CancellationToken cancellationToken);

        Task<CategoryResponse> ToggleFeaturedAsync(int id, CancellationToken cancellationToken);

        Task DeleteAsync(int id, CancellationToken cancellationToken);
    }
}
