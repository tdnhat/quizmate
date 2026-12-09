using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Api.Extensions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Quizzes;
using QuizMate.Application.Quizzes.Commands.QuizImages;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quiz;

namespace QuizMate.Api.Controllers
{
    [Route("api/quizzes")]
    [ApiController]
    public class QuizController : ControllerBase
    {
        private readonly ICommandDispatcher _commands;
        private readonly IQueryDispatcher _queries;

        public QuizController(ICommandDispatcher commands
            , IQueryDispatcher queries)
        {
            _commands = commands;
            _queries = queries;
        }

        [HttpGet]
        public Task<PagingResult<QuizSummaryResponse>> GetAllQuizzes([FromQuery] QuizQueryObject queryObject, CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetQuizzesQuery(queryObject), cancellationToken);

        [HttpGet("{id:int}")]
        public Task<TakeQuizResponse> GetQuizById([FromRoute] int id, CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetQuizByIdQuery(id), cancellationToken);

        [HttpGet("slug/{slug}")]
        public Task<TakeQuizResponse> GetQuizBySlug([FromRoute] string slug, CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetQuizBySlugQuery(slug), cancellationToken);

        [HttpGet("category/{slug}")]
        public Task<PagingResult<QuizSummaryResponse>> GetQuizzesByCategorySlug([FromRoute] string slug, [FromQuery] QuizQueryObject queryObject, CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetQuizzesByCategoryQuery(slug, queryObject), cancellationToken);

        [HttpPost("upload-thumbnail")]
        [Authorize]
        public async Task<ThumbnailResponse> UploadQuizThumbnail(IFormFile? file, CancellationToken cancellationToken)
        {
            using var upload = file.ToFileUpload();
            return await _commands.SendAsync(new UploadQuizImageCommand(upload), cancellationToken);
        }

        [HttpPost("upload-question-image")]
        [Authorize]
        public async Task<ThumbnailResponse> UploadQuestionImage(IFormFile? file, CancellationToken cancellationToken)
        {
            using var upload = file.ToFileUpload();
            return await _commands.SendAsync(new UploadQuizImageCommand(upload), cancellationToken);
        }

        [HttpDelete("destroy-thumbnail/{publicId}")]
        [Authorize]
        public async Task<IActionResult> DestroyQuizThumbnail([FromRoute] string publicId, CancellationToken cancellationToken)
        {
            await _commands.SendAsync(new DestroyQuizImageCommand(publicId), cancellationToken);
            return Ok();
        }

        [HttpDelete("destroy-question-image/{publicId}")]
        [Authorize]
        public async Task<IActionResult> DestroyQuestionImage([FromRoute] string publicId, CancellationToken cancellationToken)
        {
            await _commands.SendAsync(new DestroyQuizImageCommand(publicId), cancellationToken);
            return Ok();
        }

        [HttpPost]
        [Authorize]
        public async Task<ActionResult<QuizResponse>> CreateQuiz([FromBody] CreateQuizRequestDto request, CancellationToken cancellationToken)
        {
            var quiz = await _commands.SendAsync(new CreateQuizCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetQuizById), new { id = quiz.Id }, quiz);
        }

        [HttpPut("{id:int}")]
        [Authorize]
        public Task<QuizResponse> UpdateQuiz([FromRoute] int id, [FromBody] UpdateQuizRequestDto request, CancellationToken cancellationToken) =>
            _commands.SendAsync(new UpdateQuizCommand(id, request), cancellationToken);

        [HttpDelete("{id:int}")]
        [Authorize]
        public async Task<IActionResult> DeleteQuiz([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commands.SendAsync(new DeleteQuizCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpPost("ai-generate")]
        [Authorize]
        public Task<GeneratedQuizDraftResponse> GenerateAiQuiz([FromBody] GenerateAiQuizRequestDto request, CancellationToken cancellationToken) =>
            _commands.SendAsync(new GenerateAiQuizCommand(request), cancellationToken);

        [HttpGet("my-quizzes")]
        [Authorize]
        public Task<PagingResult<QuizSummaryResponse>> GetMyQuizzes([FromQuery] QuizQueryObject queryObject, CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetMyQuizzesQuery(queryObject), cancellationToken);
    }
}
