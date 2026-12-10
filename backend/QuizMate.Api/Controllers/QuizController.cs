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
using QuizMate.Domain.Enums;
using QuizMate.Domain.Constants;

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

        [HttpGet("management")]
        [HttpGet("manage")] // Compatibility route
        [Authorize(Roles = RoleNames.Admin)]
        public Task<PagingResult<QuizSummaryResponse>> GetManageQuizzes([FromQuery] ListQuizzesRequest queryObject, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetManageQuizzesQuery(queryObject), cancellationToken);

        [HttpGet("{id:int}")]
        public Task<TakeQuizResponse> GetQuizById([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizByIdQuery(id), cancellationToken);

        [HttpGet("{id:int}/draft", Name = nameof(GetQuizForEdit))]
        [HttpGet("{id:int}/manage")] // Compatibility route
        [Authorize]
        public Task<QuizResponse> GetQuizForEdit([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizForEditQuery(id), cancellationToken);

        [HttpGet("by-slug/{slug}")]
        [HttpGet("slug/{slug}")] // Compatibility route
        public Task<TakeQuizResponse> GetQuizBySlug([FromRoute] string slug, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizBySlugQuery(slug), cancellationToken);

        [HttpGet("by-category-slug/{slug}")]
        [HttpGet("category/{slug}")] // Compatibility route
        public Task<PagingResult<QuizSummaryResponse>> GetQuizzesByCategorySlug([FromRoute] string slug, [FromQuery] ListQuizzesRequest queryObject, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizzesByCategoryQuery(slug, queryObject), cancellationToken);

        [HttpPost("thumbnails")]
        [HttpPost("upload-thumbnail")] // Compatibility route
        [Authorize]
        public async Task<ThumbnailResponse> UploadQuizThumbnail(IFormFile? file, CancellationToken cancellationToken)
        {
            using var upload = file.ToFileUpload();
            return await _commandDispatcher.SendAsync(new UploadQuizImageCommand(upload), cancellationToken);
        }

        [HttpPost("question-images")]
        [HttpPost("upload-question-image")] // Compatibility route
        [Authorize]
        public async Task<ThumbnailResponse> UploadQuestionImage(IFormFile? file, CancellationToken cancellationToken)
        {
            using var upload = file.ToFileUpload();
            return await _commandDispatcher.SendAsync(new UploadQuizImageCommand(upload), cancellationToken);
        }

        [HttpDelete("thumbnails/{publicId}")]
        [HttpDelete("destroy-thumbnail/{publicId}")] // Compatibility route
        [Authorize]
        public async Task<IActionResult> DestroyQuizThumbnail([FromRoute] string publicId, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DestroyQuizImageCommand(publicId), cancellationToken);
            return NoContent();
        }

        [HttpDelete("question-images/{publicId}")]
        [HttpDelete("destroy-question-image/{publicId}")] // Compatibility route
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

        [HttpPost("drafts")]
        [HttpPut("draft")] // Compatibility route
        [Authorize]
        public Task<QuizResponse> CreateDraft([FromBody] SaveQuizDraftRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new SaveQuizDraftCommand(null, request), cancellationToken);

        [HttpPut("{id:int}/draft")]
        [Authorize]
        public Task<QuizResponse> UpdateDraft([FromRoute] int id, [FromBody] SaveQuizDraftRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new SaveQuizDraftCommand(id, request), cancellationToken);

        [HttpPut("{id:int}")]
        [Authorize]
        public Task<QuizResponse> UpdateQuiz([FromRoute] int id, [FromBody] UpdateQuizRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateQuizCommand(id, request), cancellationToken);

        /// <summary>
        /// Validates and publishes the draft. 200 with the quiz when it was published during the request; 202 with a
        /// tracking id when a background job publishes it. The caller's realtime connection hears the outcome either way.
        /// </summary>
        [HttpPost("{id:int}/publish")]
        [Authorize]
        public async Task<ActionResult<QuizPublishResponse>> PublishQuiz([FromRoute] int id
            , [FromQuery] uint? expectedDraftVersion
            , CancellationToken cancellationToken)
        {
            var response = await _commandDispatcher.SendAsync(new PublishQuizCommand(id, expectedDraftVersion), cancellationToken);
            return response.Status == nameof(QuizPublishStatus.InProgress)
                ? AcceptedAtRoute(nameof(GetPublishStatus), new { id, trackingId = response.TrackingId }, response)
                : Ok(response);
        }

        [HttpGet("{id:int}/publish-trackings/{trackingId:int}", Name = nameof(GetPublishStatus))]
        [HttpGet("{id:int}/publish/{trackingId:int}")] // Compatibility route
        [Authorize]
        public Task<QuizPublishResponse> GetPublishStatus([FromRoute] int id
            , [FromRoute] int trackingId
            , CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizPublishStatusQuery(id, trackingId), cancellationToken);

        [HttpPost("{id:int}/archive")]
        [Authorize]
        public Task<QuizResponse> ArchiveQuiz([FromRoute] int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ArchiveQuizCommand(id), cancellationToken);

        [HttpPost("{id:int}/reactivate")]
        [Authorize]
        public Task<QuizResponse> ReactivateQuiz([FromRoute] int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ReactivateQuizCommand(id), cancellationToken);

        [HttpPatch("{id:int}/visibility")]
        [Authorize]
        public Task<QuizResponse> UpdateQuizVisibility([FromRoute] int id, [FromBody] UpdateQuizVisibilityRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateQuizVisibilityCommand(id, request.IsPublic), cancellationToken);

        [HttpPost("{id:int}/duplicate")]
        [Authorize]
        public async Task<ActionResult<QuizResponse>> DuplicateQuiz([FromRoute] int id, CancellationToken cancellationToken)
        {
            var copy = await _commandDispatcher.SendAsync(new DuplicateQuizCommand(id), cancellationToken);
            return CreatedAtRoute(nameof(GetQuizForEdit), new { id = copy.Id }, copy);
        }

        [HttpDelete("{id:int}")]
        [Authorize]
        public async Task<IActionResult> DeleteQuiz([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DeleteQuizCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpPost("generate-draft")]
        [HttpPost("ai-generate")] // Compatibility route
        [Authorize]
        public Task<GeneratedQuizDraftResponse> GenerateAiQuiz([FromBody] GenerateQuizRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new GenerateQuizCommand(request), cancellationToken);

        [HttpGet("mine")]
        [HttpGet("my-quizzes")] // Compatibility route
        [Authorize]
        public Task<PagingResult<QuizSummaryResponse>> GetMyQuizzes([FromQuery] ListQuizzesRequest queryObject, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetMyQuizzesQuery(queryObject), cancellationToken);
    }
}
