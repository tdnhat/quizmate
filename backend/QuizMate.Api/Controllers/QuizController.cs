using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Api.Extensions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Quizzes.Commands.QuizGeneration;
using QuizMate.Application.Quizzes.Commands.QuizImages;
using QuizMate.Application.Quizzes.Commands.Quizzes;
using QuizMate.Application.Quizzes.Queries.Quizzes;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.QuizGeneration.Requests;
using QuizMate.Contracts.QuizGeneration.Responses;
using QuizMate.Contracts.QuizImages.Responses;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Api.Controllers
{
    [Route("api/quizzes")]
    [ApiController]
    public sealed class QuizController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public QuizController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpGet]
        public Task<PagingResult<QuizSummaryResponse>> GetAllQuizzes([FromQuery] ListQuizzesRequest queryObject, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizzesQuery(queryObject), cancellationToken);

        [HttpGet("{id:int}")]
        public Task<TakeQuizResponse> GetQuizById([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizByIdQuery(id), cancellationToken);

        [HttpGet("slug/{slug}")]
        public Task<TakeQuizResponse> GetQuizBySlug([FromRoute] string slug, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizBySlugQuery(slug), cancellationToken);

        [HttpGet("category/{slug}")]
        public Task<PagingResult<QuizSummaryResponse>> GetQuizzesByCategorySlug([FromRoute] string slug, [FromQuery] ListQuizzesRequest queryObject, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizzesByCategoryQuery(slug, queryObject), cancellationToken);

        [HttpPost("upload-thumbnail")]
        [Authorize]
        public async Task<ThumbnailResponse> UploadQuizThumbnail(IFormFile? file, CancellationToken cancellationToken)
        {
            using var upload = file.ToFileUpload();
            return await _commandDispatcher.SendAsync(new UploadQuizImageCommand(upload), cancellationToken);
        }

        [HttpPost("upload-question-image")]
        [Authorize]
        public async Task<ThumbnailResponse> UploadQuestionImage(IFormFile? file, CancellationToken cancellationToken)
        {
            using var upload = file.ToFileUpload();
            return await _commandDispatcher.SendAsync(new UploadQuizImageCommand(upload), cancellationToken);
        }

        [HttpDelete("destroy-thumbnail/{publicId}")]
        [Authorize]
        public async Task<IActionResult> DestroyQuizThumbnail([FromRoute] string publicId, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DestroyQuizImageCommand(publicId), cancellationToken);
            return NoContent();
        }

        [HttpDelete("destroy-question-image/{publicId}")]
        [Authorize]
        public async Task<IActionResult> DestroyQuestionImage([FromRoute] string publicId, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DestroyQuizImageCommand(publicId), cancellationToken);
            return NoContent();
        }

        [HttpPost]
        [Authorize]
        public async Task<ActionResult<QuizResponse>> CreateQuiz([FromBody] CreateQuizRequest request, CancellationToken cancellationToken)
        {
            var quiz = await _commandDispatcher.SendAsync(new CreateQuizCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetQuizById), new { id = quiz.Id }, quiz);
        }

        [HttpPut("{id:int}")]
        [Authorize]
        public Task<QuizResponse> UpdateQuiz([FromRoute] int id, [FromBody] UpdateQuizRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateQuizCommand(id, request), cancellationToken);

        [HttpDelete("{id:int}")]
        [Authorize]
        public async Task<IActionResult> DeleteQuiz([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DeleteQuizCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpPost("ai-generate")]
        [Authorize]
        public Task<GeneratedQuizDraftResponse> GenerateAiQuiz([FromBody] GenerateQuizRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new GenerateQuizCommand(request), cancellationToken);

        [HttpGet("my-quizzes")]
        [Authorize]
        public Task<PagingResult<QuizSummaryResponse>> GetMyQuizzes([FromQuery] ListQuizzesRequest queryObject, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetMyQuizzesQuery(queryObject), cancellationToken);
    }
}
