using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Categories.Requests;
using QuizMate.Contracts.Categories.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Categories.Queries.Categories
{
    internal interface ICategoryQueryService : IFeatureService
    {
        Task<List<CategoryResponse>> ListAsync(CategoryListing listing, CancellationToken cancellationToken);

        Task<PagingResult<CategoryResponse>> ListManageAsync(ListCategoriesRequest request, CancellationToken cancellationToken);

        Task<CategoryResponse> GetByIdAsync(int id, CancellationToken cancellationToken);

        Task<CategoryResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken);
    }
}
