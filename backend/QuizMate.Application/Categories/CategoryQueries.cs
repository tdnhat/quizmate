using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Category;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Categories
{
    public record GetCategoriesQuery(CategoryListing Listing = CategoryListing.All) : IQuery<List<CategoryDto>>;

    public record GetCategoryByIdQuery(int Id) : IQuery<CategoryDto>;

    public record GetCategoryBySlugQuery(string Slug) : IQuery<CategoryDto>;

    internal sealed class GetCategoriesHandler : IQueryHandler<GetCategoriesQuery, List<CategoryDto>>
    {
        private readonly CategoryService _service;

        public GetCategoriesHandler(CategoryService service)
        {
            _service = service;
        }

        public Task<List<CategoryDto>> HandleAsync(GetCategoriesQuery query, CancellationToken cancellationToken) =>
            _service.ListAsync(query.Listing, cancellationToken);
    }

    internal sealed class GetCategoryByIdHandler : IQueryHandler<GetCategoryByIdQuery, CategoryDto>
    {
        private readonly CategoryService _service;

        public GetCategoryByIdHandler(CategoryService service)
        {
            _service = service;
        }

        public Task<CategoryDto> HandleAsync(GetCategoryByIdQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.Id, cancellationToken);
    }

    internal sealed class GetCategoryBySlugHandler : IQueryHandler<GetCategoryBySlugQuery, CategoryDto>
    {
        private readonly CategoryService _service;

        public GetCategoryBySlugHandler(CategoryService service)
        {
            _service = service;
        }

        public Task<CategoryDto> HandleAsync(GetCategoryBySlugQuery query, CancellationToken cancellationToken) =>
            _service.GetBySlugAsync(query.Slug, cancellationToken);
    }
}
