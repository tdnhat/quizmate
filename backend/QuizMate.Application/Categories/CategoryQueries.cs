using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Category;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Categories
{
    public record GetCategoriesQuery(CategoryListing Listing = CategoryListing.All) : IQuery<List<CategoryDto>>;

    public record GetCategoryByIdQuery(string Id) : IQuery<CategoryDto>;

    public record GetCategoryBySlugQuery(string Slug) : IQuery<CategoryDto>;

    internal sealed class GetCategoriesHandler(CategoryService service) : IQueryHandler<GetCategoriesQuery, List<CategoryDto>>
    {
        public Task<List<CategoryDto>> HandleAsync(GetCategoriesQuery query, CancellationToken cancellationToken) =>
            service.ListAsync(query.Listing, cancellationToken);
    }

    internal sealed class GetCategoryByIdHandler(CategoryService service) : IQueryHandler<GetCategoryByIdQuery, CategoryDto>
    {
        public Task<CategoryDto> HandleAsync(GetCategoryByIdQuery query, CancellationToken cancellationToken) =>
            service.GetByIdAsync(query.Id, cancellationToken);
    }

    internal sealed class GetCategoryBySlugHandler(CategoryService service) : IQueryHandler<GetCategoryBySlugQuery, CategoryDto>
    {
        public Task<CategoryDto> HandleAsync(GetCategoryBySlugQuery query, CancellationToken cancellationToken) =>
            service.GetBySlugAsync(query.Slug, cancellationToken);
    }
}
