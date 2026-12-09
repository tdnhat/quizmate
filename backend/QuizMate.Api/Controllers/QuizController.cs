using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Quizzes;
using QuizMate.Contracts.Quiz;

namespace QuizMate.Api.Controllers
{
    [Route("api/quizzes")]
    [ApiController]
    public class QuizController(ICommandDispatcher commands, IQueryDispatcher queries) : ControllerBase
    {
        [HttpGet]
        public async Task<IActionResult> GetAllQuizzes([FromQuery] QuizQueryObject queryObject, CancellationToken cancellationToken) =>
            Ok(await queries.QueryAsync(new GetQuizzesQuery(queryObject), cancellationToken));

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetQuizById([FromRoute] int id, CancellationToken cancellationToken) =>
            Ok(await queries.QueryAsync(new GetQuizByIdQuery(id), cancellationToken));

        [HttpGet("slug/{slug}")]
        public async Task<IActionResult> GetQuizBySlug([FromRoute] string slug, CancellationToken cancellationToken) =>
            Ok(await queries.QueryAsync(new GetQuizBySlugQuery(slug), cancellationToken));

        [HttpGet("category/{slug}")]
        public async Task<IActionResult> GetQuizzesByCategorySlug([FromRoute] string slug, [FromQuery] QuizQueryObject queryObject, CancellationToken cancellationToken) =>
            Ok(await queries.QueryAsync(new GetQuizzesByCategoryQuery(slug, queryObject), cancellationToken));

        [HttpPost("upload-thumbnail")]
        [Authorize]
        public async Task<IActionResult> UploadQuizThumbnail(IFormFile file, CancellationToken cancellationToken) =>
            Ok(await commands.SendAsync(new UploadQuizImageCommand(file), cancellationToken));

        [HttpPost("upload-question-image")]
        [Authorize]
        public async Task<IActionResult> UploadQuestionImage(IFormFile file, CancellationToken cancellationToken) =>
            Ok(await commands.SendAsync(new UploadQuizImageCommand(file), cancellationToken));

        [HttpDelete("destroy-thumbnail/{publicId}")]
        [Authorize]
        public async Task<IActionResult> DestroyQuizThumbnail([FromRoute] string publicId, CancellationToken cancellationToken)
        {
            await commands.SendAsync(new DestroyQuizImageCommand(publicId), cancellationToken);
            return Ok();
        }

        [HttpDelete("destroy-question-image/{publicId}")]
        [Authorize]
        public async Task<IActionResult> DestroyQuestionImage([FromRoute] string publicId, CancellationToken cancellationToken)
        {
            await commands.SendAsync(new DestroyQuizImageCommand(publicId), cancellationToken);
            return Ok();
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> CreateQuiz([FromBody] CreateQuizRequestDto request, CancellationToken cancellationToken)
        {
            var quiz = await commands.SendAsync(new CreateQuizCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetQuizById), new { id = quiz.Id }, quiz);
        }

        [HttpPut("{id:int}")]
        [Authorize]
        public async Task<IActionResult> UpdateQuiz([FromRoute] int id, [FromBody] UpdateQuizRequestDto request, CancellationToken cancellationToken) =>
            Ok(await commands.SendAsync(new UpdateQuizCommand(id, request), cancellationToken));

        [HttpDelete("{id:int}")]
        [Authorize]
        public async Task<IActionResult> DeleteQuiz([FromRoute] int id, CancellationToken cancellationToken)
        {
            await commands.SendAsync(new DeleteQuizCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpPost("ai-generate")]
        [Authorize]
        public async Task<IActionResult> GenerateAiQuiz([FromBody] GenerateAiQuizRequestDto request, CancellationToken cancellationToken) =>
            Ok(await commands.SendAsync(new GenerateAiQuizCommand(request), cancellationToken));

        [HttpGet("my-quizzes")]
        [Authorize]
        public async Task<IActionResult> GetMyQuizzes([FromQuery] QuizQueryObject queryObject, CancellationToken cancellationToken) =>
            Ok(await queries.QueryAsync(new GetMyQuizzesQuery(queryObject), cancellationToken));
    }
}
