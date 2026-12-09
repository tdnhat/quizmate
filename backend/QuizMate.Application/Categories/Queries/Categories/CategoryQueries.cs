using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Categories.Responses;
using QuizMate.Domain.Categories.Repositories;
using QuizMate.Domain.Enums;

namespace QuizMate.Application.Categories.Queries.Categories
{
    public record GetCategoriesQuery(CategoryListing Listing = CategoryListing.All) : IQuery<List<CategoryResponse>>;

    internal sealed class GetCategoriesQueryHandler
        : IQueryHandler<GetCategoriesQuery, List<CategoryResponse>>
    {
        private readonly ICategoryQueryService _service;

        public GetCategoriesQueryHandler(ICategoryQueryService service)
        {
            _service = service;
        }

        public Task<List<CategoryResponse>> HandleAsync(GetCategoriesQuery query, CancellationToken cancellationToken) =>
            _service.ListAsync(query.Listing, cancellationToken);
    }

    public record GetCategoryByIdQuery(int Id) : IQuery<CategoryResponse>;

    internal sealed class GetCategoryByIdQueryHandler
        : IQueryHandler<GetCategoryByIdQuery, CategoryResponse>
    {
        private readonly ICategoryQueryService _service;

        public GetCategoryByIdQueryHandler(ICategoryQueryService service)
        {
            _service = service;
        }

        public Task<CategoryResponse> HandleAsync(GetCategoryByIdQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.Id, cancellationToken);
    }

    public record GetCategoryBySlugQuery(string Slug) : IQuery<CategoryResponse>;

    internal sealed class GetCategoryBySlugQueryHandler
        : IQueryHandler<GetCategoryBySlugQuery, CategoryResponse>
    {
        private readonly ICategoryQueryService _service;

        public GetCategoryBySlugQueryHandler(ICategoryQueryService service)
        {
            _service = service;
        }

        public Task<CategoryResponse> HandleAsync(GetCategoryBySlugQuery query, CancellationToken cancellationToken) =>
            _service.GetBySlugAsync(query.Slug, cancellationToken);
    }
}
