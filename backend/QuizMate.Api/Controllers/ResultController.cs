using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Results.Commands.Results;
using QuizMate.Application.Results.Queries.Results;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;
using QuizMate.Domain.Constants;

namespace QuizMate.Api.Controllers
{
    [Route("api/results")]
    [ApiController]
    [Authorize]
    public sealed class ResultController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public ResultController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpGet]
        [Authorize(Roles = RoleNames.Admin)]
        public Task<PagingResult<ResultSummaryResponse>> GetAllResults([FromQuery] ListAllResultsRequest request, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetAllResultsQuery(request), cancellationToken);

        [HttpGet("mine")]
        public Task<PagingResult<ResultSummaryResponse>> GetMyResults([FromQuery] PagingRequest request, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetMyResultsQuery(request), cancellationToken);

        [HttpGet("{id:int}")]
        public Task<ResultResponse> GetResultById([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetResultByIdQuery(id), cancellationToken);

        [HttpGet("submissions/{clientSubmissionId:guid}")]
        public Task<ResultSubmissionStatusResponse> GetSubmissionStatus([FromRoute] Guid clientSubmissionId, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetResultSubmissionStatusQuery(clientSubmissionId), cancellationToken);

        [HttpPost]
        public async Task<ActionResult<int>> SubmitQuiz([FromBody] SubmitResultRequest request, CancellationToken cancellationToken)
        {
            var id = await _commandDispatcher.SendAsync(new SubmitResultCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetResultById), new { id }, id);
        }

        [HttpPost("submissions/{clientSubmissionId:guid}/abort")]
        public Task<ResultSubmissionStatusResponse> AbortSubmission([FromRoute] Guid clientSubmissionId, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new AbortResultSubmissionCommand(clientSubmissionId), cancellationToken);

        [HttpPut("{id:int}/feedback")]
        [Authorize(Roles = $"{RoleNames.Teacher},{RoleNames.Admin}")]
        public Task<UpdateResultFeedbackResponse> UpdateFeedback(
            [FromRoute] int id,
            [FromBody] UpdateResultFeedbackRequest request,
            CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new UpdateResultFeedbackCommand(id, request), cancellationToken);
    }
}
