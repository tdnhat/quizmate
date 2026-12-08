using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Contracts.Result;
using QuizMate.Api.Extensions;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Interfaces;
using QuizMate.Application.Mappers;
using QuizMate.Domain.Entities;

namespace QuizMate.Api.Controllers
{
    [Route("api/results")]
    [ApiController]
    [Authorize]
    public class ResultController : ControllerBase
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        public ResultController(ICurrentUser currentUser, IUnitOfWork unitOfWork)
        {
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
        }

        [HttpGet]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAllResults()
        {
            var userId = _currentUser.Id;

            var results = await _unitOfWork.ResultRepository.GetAllResultsAsync();
            return Ok(results.Select(r => r.ToDto()));
        }

        [HttpGet("user")]
        public async Task<IActionResult> GetResultsByUserId()
        {
            var userId = _currentUser.Id;

            var results = await _unitOfWork.ResultRepository.GetResultsByUserIdAsync(userId);
            return Ok(results.Select(r => r.ToDto()));
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetResultById([FromRoute] string id)
        {
            var userId = _currentUser.Id;

            var result = await _unitOfWork.ResultRepository.GetResultByIdAsync(id);
            if (result == null)
            {
                return NotFound();
            }

            if (result.AppUserId != userId && !User.IsInRole("Admin"))
            {
                return Forbid();
            }
            return Ok(result.ToDto());
        }

        [HttpPost]
        public async Task<IActionResult> SubmitQuiz([FromBody] CreateResultRequestDto createResultRequestDto)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var userId = _currentUser.Id;

            var result = createResultRequestDto.ToModel();
            result.AppUserId = userId;
            var submittedResult = await _unitOfWork.ResultRepository.SubmitQuizAsync(result);
            await _unitOfWork.SaveChangesAsync();

            return CreatedAtAction(nameof(GetResultById), new { id = submittedResult.Id }, submittedResult.ToDto());
        }
    }
}