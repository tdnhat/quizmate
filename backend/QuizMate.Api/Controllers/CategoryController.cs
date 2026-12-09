using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Categories;
using QuizMate.Contracts.Category;
using QuizMate.Domain.Repositories;

namespace QuizMate.Api.Controllers
{
    [Route("api/categories")]
    [ApiController]
    public class CategoryController : ControllerBase
    {
        private readonly ICommandDispatcher _commands;
        private readonly IQueryDispatcher _queries;

        public CategoryController(ICommandDispatcher commands
            , IQueryDispatcher queries)
        {
            _commands = commands;
            _queries = queries;
        }

        [HttpGet]
        public Task<List<CategoryResponse>> GetAllCategories(CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetCategoriesQuery(), cancellationToken);

        [HttpGet("{id:int}")]
        public Task<CategoryResponse> GetCategoryById([FromRoute] int id, CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetCategoryByIdQuery(id), cancellationToken);

        [HttpGet("slug/{slug}")]
        public Task<CategoryResponse> GetCategoryBySlug([FromRoute] string slug, CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetCategoryBySlugQuery(slug), cancellationToken);

        [HttpGet("featured")]
        public Task<List<CategoryResponse>> GetFeaturedCategories(CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetCategoriesQuery(CategoryListing.Featured), cancellationToken);

        [HttpGet("popular")]
        public Task<List<CategoryResponse>> GetPopularCategories(CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetCategoriesQuery(CategoryListing.Popular), cancellationToken);

        [HttpGet("recently-added")]
        public Task<List<CategoryResponse>> GetRecentlyAddedCategories(CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetCategoriesQuery(CategoryListing.RecentlyAdded), cancellationToken);

        [HttpPost("toggle-featured/{id:int}")]
        [Authorize(Roles = "Admin")]
        public Task<CategoryResponse> ToggleFeatured([FromRoute] int id, CancellationToken cancellationToken) =>
            _commands.SendAsync(new ToggleFeaturedCategoryCommand(id), cancellationToken);

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<CategoryResponse>> CreateCategory([FromBody] CreateCategoryRequestDto request, CancellationToken cancellationToken)
        {
            var category = await _commands.SendAsync(new CreateCategoryCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetCategoryById), new { id = category.Id }, category);
        }

        [HttpPut("{id:int}")]
        [Authorize(Roles = "Admin")]
        public Task<CategoryResponse> UpdateCategory([FromRoute] int id, [FromBody] UpdateCategoryRequestDto request, CancellationToken cancellationToken) =>
            _commands.SendAsync(new UpdateCategoryCommand(id, request), cancellationToken);

        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteCategory([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commands.SendAsync(new DeleteCategoryCommand(id), cancellationToken);
            return NoContent();
        }
    }
}
