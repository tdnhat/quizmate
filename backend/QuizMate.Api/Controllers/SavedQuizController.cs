using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Contracts.Quiz;
using QuizMate.Api.Extensions;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Interfaces;
using QuizMate.Application.Mappers;
using QuizMate.Domain.Entities;
using QuizMate.Contracts.Quiz;

namespace QuizMate.Api.Controllers
{
    [ApiController]
    [Route("api/saved-quizzes")]
    [Authorize]
    public class SavedQuizController : ControllerBase
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;

        public SavedQuizController(ICurrentUser currentUser, IUnitOfWork unitOfWork)
        {
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
        }

        [HttpPost("{quizId}/toggle")]
        public async Task<ActionResult<bool>> ToggleSaveQuiz(string quizId)
        {
            try
            {
                var userId = _currentUser.Id;

                var quiz = await _unitOfWork.QuizRepository.GetQuizByIdAsync(quizId);
                if (quiz == null)
                {
                    return NotFound("Quiz not found");
                }

                var isSaved = await _unitOfWork.SavedQuizRepository.ToggleSaveQuizAsync(quizId, userId);
                await _unitOfWork.SaveChangesAsync();

                return Ok(new { isSaved });
            }
            catch (Exception ex)
            {
                return BadRequest(new { error = "Failed to toggle quiz save status", details = ex.Message });
            }
        }

        [HttpGet("is-saved/{quizId}")]
        public async Task<ActionResult<bool>> IsQuizSaved(string quizId)
        {
            try
            {
                var userId = _currentUser.Id;

                var quiz = await _unitOfWork.QuizRepository.GetQuizByIdAsync(quizId);
                if (quiz == null)
                {
                    return NotFound("Quiz not found");
                }

                var isSaved = await _unitOfWork.SavedQuizRepository.IsSavedByUserAsync(quizId, userId);

                return Ok(new { isSaved });
            }
            catch (Exception ex)
            {
                return BadRequest(new { error = "Failed to check quiz save status", details = ex.Message });
            }
        }

        [HttpGet]
        public async Task<ActionResult<List<Quiz>>> GetSavedQuizzes([FromQuery] QuizQueryObject queryObject)
        {
            try
            {
                var userId = _currentUser.Id;

                var savedQuizzes = await _unitOfWork.SavedQuizRepository.GetUserSavedQuizzesAsync(userId, queryObject);

                return Ok(savedQuizzes.Select(quiz => quiz.ToSummaryDto()));
            }
            catch (Exception ex)
            {
                return BadRequest(new { error = "Failed to fetch saved quizzes", details = ex.Message });
            }
        }
    }
}