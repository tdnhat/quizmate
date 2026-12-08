using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Contracts.Category;
using QuizMate.Application.Interfaces;
using QuizMate.Application.Mappers;
using QuizMate.Domain.Entities;

namespace QuizMate.Api.Controllers
{
    [Route("api/categories")]
    [ApiController]
    public class CategoryController : ControllerBase
    {
        private readonly IUnitOfWork _unitOfWork;

        public CategoryController(IUnitOfWork unitOfWork)
        {
            _unitOfWork = unitOfWork;
        }

        [HttpGet]
        public async Task<IActionResult> GetAllCategories()
        {
            var categories = await _unitOfWork.CategoryRepository.GetAllCategoriesAsync();
            return Ok(categories.ToDtoList());
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetCategoryById([FromRoute] string id)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }
            var category = await _unitOfWork.CategoryRepository.GetCategoryByIdAsync(id);
            if (category == null)
            {
                return NotFound();
            }
            return Ok(category.ToDto());
        }

        [HttpGet("slug/{slug}")]
        public async Task<IActionResult> GetCategoryBySlug([FromRoute] string slug)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }
            var category = await _unitOfWork.CategoryRepository.GetCategoryBySlugAsync(slug);
            if (category == null)
            {
                return NotFound();
            }
            return Ok(category.ToDto());
        }

        [HttpGet("featured")]
        public async Task<IActionResult> GetFeaturedCategories()
        {
            var categories = await _unitOfWork.CategoryRepository.GetFeaturedCategoriesAsync();
            return Ok(categories.ToDtoList());
        }

        [HttpGet("popular")]
        public async Task<IActionResult> GetPopularCategories()
        {
            var categories = await _unitOfWork.CategoryRepository.GetPopularCategoriesAsync();
            return Ok(categories.ToDtoList());
        }

        [HttpGet("recently-added")]
        public async Task<IActionResult> GetRecentlyAddedCategories()
        {
            var categories = await _unitOfWork.CategoryRepository.GetRecentlyAddedCategoriesAsync();
            return Ok(categories.ToDtoList());
        }

        [HttpPost("toggle-featured/{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> ToggleFeatured([FromRoute] string id)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }
            var category = await _unitOfWork.CategoryRepository.ToggleFeaturedAsync(id);
            await _unitOfWork.SaveChangesAsync();
            if (category == null)
            {
                return NotFound();
            }
            return Ok(category.ToDto());
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> CreateCategory([FromBody] CreateCategoryRequestDto createCategoryRequestDto)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }
            var createdCategory = await _unitOfWork.CategoryRepository.CreateCategoryAsync(createCategoryRequestDto.FromCreateDto());
            await _unitOfWork.SaveChangesAsync();
            if (createdCategory == null)
            {
                return BadRequest();
            }
            return CreatedAtAction(nameof(GetCategoryById), new { id = createdCategory.Id }, createdCategory.ToDto());
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateCategory([FromRoute] string id, [FromBody] UpdateCategoryRequestDto updateCategoryRequestDto)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }
            var updatedCategory = await _unitOfWork.CategoryRepository.UpdateCategoryAsync(id, updateCategoryRequestDto.FromUpdateDto(id));
            await _unitOfWork.SaveChangesAsync();
            if (updatedCategory == null)
            {
                return NotFound();
            }
            return Ok(updatedCategory.ToDto());
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteCategory([FromRoute] string id)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }
            var deletedCategory = await _unitOfWork.CategoryRepository.DeleteCategoryAsync(id);
            await _unitOfWork.SaveChangesAsync();
            if (!deletedCategory)
            {
                return NotFound();
            }
            return NoContent();
        }
    }
}