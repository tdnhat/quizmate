using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Categories.Requests;
using QuizMate.Contracts.Categories.Responses;

namespace QuizMate.Application.Categories.Commands.Categories
{
    internal interface ICategoryCommandService : IFeatureService
    {
        Task<int> CreateAsync(CreateCategoryRequest request, CancellationToken cancellationToken);

        Task<int> UpdateAsync(int id, UpdateCategoryRequest request, CancellationToken cancellationToken);

        Task<int> ToggleFeaturedAsync(int id, CancellationToken cancellationToken);

        Task<ToggleActiveCategoryResponse> ToggleActiveAsync(int id, CancellationToken cancellationToken);

        Task ReorderAsync(ReorderCategoriesRequest request, CancellationToken cancellationToken);

        Task DeleteAsync(int id, int? reassignToCategoryId, CancellationToken cancellationToken);
    }
}
