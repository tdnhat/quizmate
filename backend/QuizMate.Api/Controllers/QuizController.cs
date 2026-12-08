using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Contracts.Quiz;
using QuizMate.Api.Extensions;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Interfaces;
using QuizMate.Application.Mappers;
using QuizMate.Domain.Entities;

namespace QuizMate.Api.Controllers
{
    [Route("api/quizzes")]
    [ApiController]
    public class QuizController : ControllerBase
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly ILogger<QuizController> _logger;
        private readonly ICloudinaryService _cloudinaryService;
        private readonly IQuizAiService _quizAiService;

        public QuizController(
            ICurrentUser currentUser,
            IUnitOfWork unitOfWork,
            ICloudinaryService cloudinaryService,
            IQuizAiService quizAiService,
            ILogger<QuizController> logger)
        {
            _logger = logger;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _cloudinaryService = cloudinaryService;
            _quizAiService = quizAiService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAllQuizzes([FromQuery] QuizQueryObject queryObject)
        {
            var quizzes = await _unitOfWork.QuizRepository.GetAllQuizzesAsync(queryObject);
            if (quizzes == null)
            {
                return NotFound();
            }
            return Ok(quizzes.Select(quiz => quiz.ToSummaryDto()));
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetQuizById([FromRoute] string id)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }
            var quiz = await _unitOfWork.QuizRepository.GetQuizByIdAsync(id);
            if (quiz == null)
            {
                return NotFound();
            }
            return Ok(quiz.ToDto());
        }

        [HttpGet("slug/{slug}")]
        public async Task<IActionResult> GetQuizBySlug([FromRoute] string slug)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }
            var quiz = await _unitOfWork.QuizRepository.GetQuizBySlugAsync(slug);
            if (quiz == null)
            {
                return NotFound();
            }
            return Ok(quiz.ToDto());
        }

        [HttpGet("category/{slug}")]
        public async Task<IActionResult> GetQuizzesByCategorySlug([FromRoute] string slug)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var quizzes = await _unitOfWork.QuizRepository.GetQuizzesByCategorySlugAsync(slug);
            if (quizzes == null)
            {
                return NotFound();
            }
            return Ok(quizzes.Select(quiz => quiz.ToSummaryDto()));
        }

        [HttpPost("upload-thumbnail")]
        [Authorize]
        public async Task<IActionResult> UploadQuizThumbnail(IFormFile file)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            if (file == null || file.Length == 0)
            {
                return BadRequest("No file uploaded");
            }

            string thumbnailUrl;
            try
            {
                thumbnailUrl = await _cloudinaryService.UploadQuizThumbnailAsync(file);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }

            return Ok(new ThumbnailResponseDto { ThumbnailUrl = thumbnailUrl });
        }

        [HttpPost("upload-question-image")]
        [Authorize]
        public async Task<IActionResult> UploadQuestionImage(IFormFile file)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            if (file == null || file.Length == 0)
            {
                return BadRequest("No file uploaded");
            }

            string imageUrl;
            try
            {
                imageUrl = await _cloudinaryService.UploadQuizThumbnailAsync(file);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }

            return Ok(new ThumbnailResponseDto { ThumbnailUrl = imageUrl });
        }

        [HttpDelete("destroy-thumbnail/{publicId}")]
        [Authorize]
        public async Task<IActionResult> DestroyQuizThumbnail([FromRoute] string publicId)
        {
            if (!await CanDestroyImageAsync(publicId))
            {
                return Forbid();
            }

            await _cloudinaryService.DestroyThumbnailAsync(publicId);
            return Ok();
        }

        [HttpDelete("destroy-question-image/{publicId}")]
        [Authorize]
        public async Task<IActionResult> DestroyQuestionImage([FromRoute] string publicId)
        {
            if (!await CanDestroyImageAsync(publicId))
            {
                return Forbid();
            }

            await _cloudinaryService.DestroyThumbnailAsync(publicId);
            return Ok();
        }

        private async Task<bool> CanDestroyImageAsync(string publicId)
        {
            if (string.IsNullOrWhiteSpace(publicId) || publicId.Contains('/'))
            {
                return false;
            }

            if (User.IsInRole("Admin"))
            {
                return true;
            }

            var userId = _currentUser.Id;

            return !await _unitOfWork.QuizRepository.IsImageUsedByOtherUserAsync(publicId, userId);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> CreateQuiz([FromBody] CreateQuizRequestDto createQuizRequestDto)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var userId = _currentUser.Id;

            var quizModel = createQuizRequestDto.ToModelFromCreateDto(userId);
            var createdQuiz = await _unitOfWork.QuizRepository.CreateQuizAsync(quizModel);
            await _unitOfWork.SaveChangesAsync();

            if (createdQuiz == null)
            {
                return BadRequest("Failed to create quiz");
            }

            // Reload with Category and AppUser so the response includes them
            var savedQuiz = await _unitOfWork.QuizRepository.GetQuizByIdAsync(createdQuiz.Id) ?? createdQuiz;
            return CreatedAtAction(nameof(GetQuizById), new { id = savedQuiz.Id }, savedQuiz.ToDto());
        }

        [HttpPut("{id}")]
        [Authorize]
        public async Task<IActionResult> UpdateQuiz([FromRoute] string id, [FromBody] UpdateQuizRequestDto updateQuizRequestDto)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var quiz = await _unitOfWork.QuizRepository.GetQuizByIdAsync(id);
            if (quiz == null)
            {
                return NotFound();
            }

            var userId = _currentUser.Id;

            if (quiz.AppUserId != userId && !User.IsInRole("Admin"))
            {
                return Forbid();
            }

            // Keep the original owner even when an admin edits the quiz
            var updatedQuiz = updateQuizRequestDto.ToModelFromUpdateDto(quiz.AppUserId, quiz.Id);
            await _unitOfWork.QuizRepository.UpdateQuizAsync(quiz.Id, updatedQuiz);
            await _unitOfWork.SaveChangesAsync();

            return Ok(updatedQuiz.ToDto());
        }

        [HttpDelete("{id}")]
        [Authorize]
        public async Task<IActionResult> DeleteQuiz([FromRoute] string id)
        {
            try
            {
                var quiz = await _unitOfWork.QuizRepository.GetQuizByIdAsync(id);
                if (quiz == null)
                {
                    return NotFound();
                }

                var userId = _currentUser.Id;

                // Check if the user is authorized to delete this quiz
                if (quiz.AppUserId != userId && !User.IsInRole("Admin"))
                {
                    return Forbid();
                }

                if (!string.IsNullOrEmpty(quiz.Thumbnail))
                {
                    var publicId = quiz.Thumbnail.Split('/').Last().Split('.')[0];
                    await _cloudinaryService.DestroyThumbnailAsync(publicId);
                }

                var result = await _unitOfWork.QuizRepository.DeleteQuizAsync(id);
                if (!result)
                {
                    return BadRequest("Failed to delete quiz");
                }

                await _unitOfWork.SaveChangesAsync();

                return NoContent();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting quiz {QuizId}", id);

                return StatusCode(500, $"An error occurred while deleting the quiz: {ex.Message}");
            }
        }

        [HttpPost("ai-generate")]
        [Authorize]
        public async Task<IActionResult> GenerateAiQuiz([FromBody] GenerateAiQuizRequestDto request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            try
            {
                // Call the AI service without saving to database
                var generatedQuiz = await _quizAiService.GenerateQuizAsync(request);

                // Return the generated quiz directly to the client
                return Ok(generatedQuiz);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error generating quiz: {ex.Message}");
            }
        }

        [HttpGet("my-quizzes")]
        [Authorize]
        public async Task<IActionResult> GetMyQuizzes([FromQuery] QuizQueryObject queryObject)
        {
            var userId = _currentUser.Id;

            var quizzes = await _unitOfWork.QuizRepository.GetMyQuizzesAsync(userId, queryObject);
            return Ok(quizzes.Select(quiz => quiz.ToSummaryDto()));
        }
    }
}