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
        public async Task<IActionResult> GetAllCategories(CancellationToken cancellationToken) =>
            Ok(await _queries.QueryAsync(new GetCategoriesQuery(), cancellationToken));

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetCategoryById([FromRoute] int id, CancellationToken cancellationToken) =>
            Ok(await _queries.QueryAsync(new GetCategoryByIdQuery(id), cancellationToken));

        [HttpGet("slug/{slug}")]
        public async Task<IActionResult> GetCategoryBySlug([FromRoute] string slug, CancellationToken cancellationToken) =>
            Ok(await _queries.QueryAsync(new GetCategoryBySlugQuery(slug), cancellationToken));

        [HttpGet("featured")]
        public async Task<IActionResult> GetFeaturedCategories(CancellationToken cancellationToken) =>
            Ok(await _queries.QueryAsync(new GetCategoriesQuery(CategoryListing.Featured), cancellationToken));

        [HttpGet("popular")]
        public async Task<IActionResult> GetPopularCategories(CancellationToken cancellationToken) =>
            Ok(await _queries.QueryAsync(new GetCategoriesQuery(CategoryListing.Popular), cancellationToken));

        [HttpGet("recently-added")]
        public async Task<IActionResult> GetRecentlyAddedCategories(CancellationToken cancellationToken) =>
            Ok(await _queries.QueryAsync(new GetCategoriesQuery(CategoryListing.RecentlyAdded), cancellationToken));

        [HttpPost("toggle-featured/{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> ToggleFeatured([FromRoute] int id, CancellationToken cancellationToken) =>
            Ok(await _commands.SendAsync(new ToggleFeaturedCategoryCommand(id), cancellationToken));

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> CreateCategory([FromBody] CreateCategoryRequestDto request, CancellationToken cancellationToken)
        {
            var category = await _commands.SendAsync(new CreateCategoryCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetCategoryById), new { id = category.Id }, category);
        }

        [HttpPut("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateCategory([FromRoute] int id, [FromBody] UpdateCategoryRequestDto request, CancellationToken cancellationToken) =>
            Ok(await _commands.SendAsync(new UpdateCategoryCommand(id, request), cancellationToken));

        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteCategory([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commands.SendAsync(new DeleteCategoryCommand(id), cancellationToken);
            return NoContent();
        }
    }
}
