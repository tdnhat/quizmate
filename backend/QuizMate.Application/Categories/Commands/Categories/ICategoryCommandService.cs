using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Categories.Requests;
using QuizMate.Contracts.Categories.Responses;

namespace QuizMate.Application.Categories.Commands.Categories
{
    internal interface ICategoryCommandService : IFeatureService
    {
        Task<CategoryResponse> CreateAsync(CreateCategoryRequest request, CancellationToken cancellationToken);

        Task<CategoryResponse> UpdateAsync(int id, UpdateCategoryRequest request, CancellationToken cancellationToken);

        Task<CategoryResponse> ToggleFeaturedAsync(int id, CancellationToken cancellationToken);

        Task<CategoryResponse> ToggleActiveAsync(int id, CancellationToken cancellationToken);

        Task ReorderAsync(ReorderCategoriesRequest request, CancellationToken cancellationToken);

        Task DeleteAsync(int id, int? reassignToCategoryId, CancellationToken cancellationToken);
    }
}
