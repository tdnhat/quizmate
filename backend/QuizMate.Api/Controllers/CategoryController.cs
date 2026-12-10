using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Categories.Commands.Categories;
using QuizMate.Application.Categories.Queries.Categories;
using QuizMate.Contracts.Categories.Requests;
using QuizMate.Contracts.Categories.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Enums;

namespace QuizMate.Api.Controllers
{
    [Route("api/categories")]
    [ApiController]
    public sealed class CategoryController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public CategoryController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpGet]
        public Task<List<CategoryResponse>> GetAllCategories(CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetCategoriesQuery(), cancellationToken);

        [HttpGet("management")]
        [HttpGet("manage")] // Compatibility route
        [Authorize(Roles = RoleNames.Admin)]
        public Task<PagingResult<CategoryResponse>> GetManageCategories([FromQuery] ListCategoriesRequest request, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetManageCategoriesQuery(request), cancellationToken);

        [HttpGet("{id:int}")]
        public Task<CategoryResponse> GetCategoryById([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetCategoryByIdQuery(id), cancellationToken);

        [HttpGet("by-slug/{slug}")]
        [HttpGet("slug/{slug}")] // Compatibility route
        public Task<CategoryResponse> GetCategoryBySlug([FromRoute] string slug, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetCategoryBySlugQuery(slug), cancellationToken);

        [HttpGet("featured")]
        public Task<List<CategoryResponse>> GetFeaturedCategories(CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetCategoriesQuery(CategoryListing.Featured), cancellationToken);

        [HttpGet("popular")]
        public Task<List<CategoryResponse>> GetPopularCategories(CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetCategoriesQuery(CategoryListing.Popular), cancellationToken);

        [HttpGet("recently-added")]
        public Task<List<CategoryResponse>> GetRecentlyAddedCategories(CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetCategoriesQuery(CategoryListing.RecentlyAdded), cancellationToken);

        [HttpPost("{id:int}/toggle-featured")]
        [HttpPost("toggle-featured/{id:int}")] // Compatibility route
        [Authorize(Roles = RoleNames.Admin)]
        public Task<CategoryResponse> ToggleFeatured([FromRoute] int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ToggleFeaturedCategoryCommand(id), cancellationToken);

        [HttpPost("{id:int}/toggle-active")]
        [HttpPatch("{id:int}/active")] // Compatibility route
        [Authorize(Roles = RoleNames.Admin)]
        public Task<CategoryResponse> ToggleActive([FromRoute] int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ToggleActiveCategoryCommand(id), cancellationToken);

        [HttpPatch("display-order")]
        [HttpPut("reorder")] // Compatibility route
        [Authorize(Roles = RoleNames.Admin)]
        public async Task<IActionResult> ReorderCategories([FromBody] ReorderCategoriesRequest request, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new ReorderCategoriesCommand(request), cancellationToken);
            return NoContent();
        }

        [HttpPost]
        [Authorize(Roles = RoleNames.Admin)]
        public async Task<ActionResult<CategoryResponse>> CreateCategory([FromBody] CreateCategoryRequest request, CancellationToken cancellationToken)
        {
            var category = await _commandDispatcher.SendAsync(new CreateCategoryCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetCategoryById), new { id = category.Id }, category);
        }

        [HttpPut("{id:int}")]
        [Authorize(Roles = RoleNames.Admin)]
        public Task<CategoryResponse> UpdateCategory([FromRoute] int id, [FromBody] UpdateCategoryRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateCategoryCommand(id, request), cancellationToken);

        [HttpDelete("{id:int}")]
        [Authorize(Roles = RoleNames.Admin)]
        public async Task<IActionResult> DeleteCategory([FromRoute] int id, [FromQuery] int? reassignToCategoryId, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DeleteCategoryCommand(id, reassignToCategoryId), cancellationToken);
            return NoContent();
        }
    }
}
