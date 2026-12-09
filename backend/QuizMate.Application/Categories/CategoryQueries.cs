using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Category;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Categories
{
    public record GetCategoriesQuery(CategoryListing Listing = CategoryListing.All) : IQuery<List<CategoryResponse>>;

    public record GetCategoryByIdQuery(int Id) : IQuery<CategoryResponse>;

    public record GetCategoryBySlugQuery(string Slug) : IQuery<CategoryResponse>;

    internal sealed class GetCategoriesHandler : IQueryHandler<GetCategoriesQuery, List<CategoryResponse>>
    {
        private readonly ICategoryService _service;

        public GetCategoriesHandler(ICategoryService service)
        {
            _service = service;
        }

        public Task<List<CategoryResponse>> HandleAsync(GetCategoriesQuery query, CancellationToken cancellationToken) =>
            _service.ListAsync(query.Listing, cancellationToken);
    }

    internal sealed class GetCategoryByIdHandler : IQueryHandler<GetCategoryByIdQuery, CategoryResponse>
    {
        private readonly ICategoryService _service;

        public GetCategoryByIdHandler(ICategoryService service)
        {
            _service = service;
        }

        public Task<CategoryResponse> HandleAsync(GetCategoryByIdQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.Id, cancellationToken);
    }

    internal sealed class GetCategoryBySlugHandler : IQueryHandler<GetCategoryBySlugQuery, CategoryResponse>
    {
        private readonly ICategoryService _service;

        public GetCategoryBySlugHandler(ICategoryService service)
        {
            _service = service;
        }

        public Task<CategoryResponse> HandleAsync(GetCategoryBySlugQuery query, CancellationToken cancellationToken) =>
            _service.GetBySlugAsync(query.Slug, cancellationToken);
    }
}
