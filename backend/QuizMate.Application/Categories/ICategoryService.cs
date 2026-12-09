using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Category;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Categories
{
    internal interface ICategoryService : IFeatureService
    {
        Task<List<CategoryDto>> ListAsync(CategoryListing listing, CancellationToken cancellationToken);

        Task<CategoryDto> GetByIdAsync(int id, CancellationToken cancellationToken);

        Task<CategoryDto> GetBySlugAsync(string slug, CancellationToken cancellationToken);

        Task<CategoryDto> CreateAsync(CreateCategoryRequestDto request, CancellationToken cancellationToken);

        Task<CategoryDto> UpdateAsync(int id, UpdateCategoryRequestDto request, CancellationToken cancellationToken);

        Task<CategoryDto> ToggleFeaturedAsync(int id, CancellationToken cancellationToken);

        Task DeleteAsync(int id, CancellationToken cancellationToken);
    }
}
