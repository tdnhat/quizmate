using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Api.Extensions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.QuestionBank.Commands.QuestionBank;
using QuizMate.Application.Quizzes.Commands.QuizGeneration;
using QuizMate.Application.Quizzes.Commands.QuizImages;
using QuizMate.Application.Quizzes.Commands.QuizPublishing;
using QuizMate.Application.Quizzes.Commands.Quizzes;
using QuizMate.Application.Quizzes.Commands.QuizLifecycle;
using QuizMate.Application.Quizzes.Queries.QuizPublishing;
using QuizMate.Application.Quizzes.Queries.Quizzes;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.QuestionBank.Requests;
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

        [AllowAnonymous]
        [HttpGet]
        public Task<PagingResult<QuizSummaryResponse>> GetAllQuizzes([FromQuery] ListQuizzesRequest queryObject, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizzesQuery(queryObject), cancellationToken);

        [HttpGet("management")]
        [Authorize(Roles = RoleNames.Admin)]
        public Task<PagingResult<QuizSummaryResponse>> GetManageQuizzes([FromQuery] ListQuizzesRequest queryObject, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetManageQuizzesQuery(queryObject), cancellationToken);

        [AllowAnonymous]
        [HttpGet("{id:int}")]
        public Task<TakeQuizResponse> GetQuizById([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizByIdQuery(id), cancellationToken);

        [HttpGet("{id:int}/draft", Name = nameof(GetQuizForEdit))]
        [Authorize]
        public Task<QuizResponse> GetQuizForEdit([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizForEditQuery(id), cancellationToken);

        [AllowAnonymous]
        [HttpGet("by-slug/{slug}")]
        [Obsolete("Use GET /api/quizzes/{id}.")]
        [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status410Gone)]
        public IActionResult GetQuizBySlug([FromRoute] string slug) =>
            Problem(statusCode: StatusCodes.Status410Gone, detail: "Use GET /api/quizzes/{id}.");

        [AllowAnonymous]
        [HttpGet("by-subject-slug/{slug}")]
        public Task<PagingResult<QuizSummaryResponse>> GetQuizzesBySubjectSlug([FromRoute] string slug, [FromQuery] ListQuizzesRequest queryObject, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizzesBySubjectQuery(slug, queryObject), cancellationToken);

        [HttpPost("thumbnails")]
        [RequestSizeLimit(UploadLimits.ImageRequestBytes)]
        [Authorize]
        public async Task<ThumbnailResponse> UploadQuizThumbnail(IFormFile? file, CancellationToken cancellationToken)
        {
            using var upload = file.ToFileUpload();
            return await _commandDispatcher.SendAsync(new UploadQuizImageCommand(upload), cancellationToken);
        }

        [HttpPost("question-images")]
        [RequestSizeLimit(UploadLimits.ImageRequestBytes)]
        [Authorize]
        public async Task<ThumbnailResponse> UploadQuestionImage(IFormFile? file, CancellationToken cancellationToken)
        {
            using var upload = file.ToFileUpload();
            return await _commandDispatcher.SendAsync(new UploadQuizImageCommand(upload), cancellationToken);
        }

        [HttpDelete("thumbnails/{publicId}")]
        [Authorize]
        public async Task<IActionResult> DestroyQuizThumbnail([FromRoute] string publicId, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DestroyQuizImageCommand(publicId), cancellationToken);
            return NoContent();
        }

        [HttpDelete("question-images/{publicId}")]
        [Authorize]
        public async Task<IActionResult> DestroyQuestionImage([FromRoute] string publicId, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DestroyQuizImageCommand(publicId), cancellationToken);
            return NoContent();
        }

        [HttpPost]
        [Authorize]
        public async Task<ActionResult<int>> CreateQuiz([FromBody] CreateQuizRequest request, CancellationToken cancellationToken)
        {
            var id = await _commandDispatcher.SendAsync(new CreateQuizCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetQuizById), new { id }, id);
        }

        [HttpPost("drafts")]
        [Authorize]
        public Task<SaveQuizDraftResponse> CreateDraft([FromBody] SaveQuizDraftRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new SaveQuizDraftCommand(null, request), cancellationToken);

        [HttpPut("{id:int}/draft")]
        [Authorize]
        public Task<SaveQuizDraftResponse> UpdateDraft([FromRoute] int id, [FromBody] SaveQuizDraftRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new SaveQuizDraftCommand(id, request), cancellationToken);

        [HttpPut("{id:int}")]
        [Authorize]
        public Task<int> UpdateQuiz([FromRoute] int id, [FromBody] UpdateQuizRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateQuizCommand(id, request), cancellationToken);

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
        [Authorize]
        public Task<QuizPublishResponse> GetPublishStatus([FromRoute] int id
            , [FromRoute] int trackingId
            , CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizPublishStatusQuery(id, trackingId), cancellationToken);

        [HttpGet("{id:int}/publish-validation")]
        [Authorize]
        public Task<QuizPublishValidationResponse> ValidatePublish([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new ValidateQuizPublishQuery(id), cancellationToken);

        [HttpPost("{id:int}/draft/discard")]
        [Authorize]
        public Task<int> DiscardDraft([FromRoute] int id
            , [FromQuery, Microsoft.AspNetCore.Mvc.ModelBinding.BindRequired] uint expectedDraftVersion
            , CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new DiscardQuizDraftCommand(id, expectedDraftVersion), cancellationToken);

        [HttpPost("{id:int}/archive")]
        [Authorize]
        public Task<int> ArchiveQuiz([FromRoute] int id, [FromQuery] uint? expectedDraftVersion, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ArchiveQuizCommand(id, expectedDraftVersion), cancellationToken);

        [HttpPost("{id:int}/reactivate")]
        [Authorize]
        public Task<int> ReactivateQuiz([FromRoute] int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ReactivateQuizCommand(id), cancellationToken);

        [HttpPatch("{id:int}/visibility")]
        [Authorize]
        public Task<int> UpdateQuizVisibility([FromRoute] int id, [FromBody] UpdateQuizVisibilityRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateQuizVisibilityCommand(id, request.IsPublic), cancellationToken);

        [HttpPost("{id:int}/duplicate")]
        [Authorize]
        public async Task<ActionResult<int>> DuplicateQuiz([FromRoute] int id, CancellationToken cancellationToken)
        {
            var copyId = await _commandDispatcher.SendAsync(new DuplicateQuizCommand(id), cancellationToken);
            return CreatedAtRoute(nameof(GetQuizForEdit), new { id = copyId }, copyId);
        }

        [HttpDelete("{id:int}")]
        [Authorize]
        public async Task<IActionResult> DeleteQuiz([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new DeleteQuizCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpPost("generate-draft")]
        [Authorize]
        public Task<GeneratedQuizDraftResponse> GenerateAiQuiz([FromBody] GenerateQuizRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new GenerateQuizCommand(request), cancellationToken);

        [HttpPost("{quizId:int}/questions/import-from-bank")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<SaveQuizDraftResponse> ImportQuestionsFromBank([FromRoute] int quizId
            , [FromBody] ImportFromBankRequest request
            , CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ImportFromBankCommand(quizId, request), cancellationToken);

        [HttpPost("generate-from-matrix")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public async Task<ActionResult<int>> GenerateQuizFromMatrix([FromBody] GenerateQuizFromMatrixRequest request, CancellationToken cancellationToken)
        {
            var id = await _commandDispatcher.SendAsync(new GenerateQuizFromMatrixCommand(request), cancellationToken);
            return CreatedAtRoute(nameof(GetQuizForEdit), new { id }, id);
        }

        [HttpGet("mine")]
        [Authorize]
        public Task<PagingResult<QuizSummaryResponse>> GetMyQuizzes([FromQuery] ListQuizzesRequest queryObject, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetMyQuizzesQuery(queryObject), cancellationToken);
    }
}
