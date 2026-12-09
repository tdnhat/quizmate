using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Categories.Responses;
using QuizMate.Domain.Categories.Repositories;

namespace QuizMate.Application.Categories.Queries.Categories
{
    internal interface ICategoryQueryService : IFeatureService
    {
        Task<List<CategoryResponse>> ListAsync(CategoryListing listing, CancellationToken cancellationToken);

        Task<CategoryResponse> GetByIdAsync(int id, CancellationToken cancellationToken);

        Task<CategoryResponse> GetBySlugAsync(string slug, CancellationToken cancellationToken);
    }
}
