using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Results.Commands.Results;
using QuizMate.Application.Results.Queries.Results;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;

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
        [Authorize(Roles = "Admin")]
        public Task<List<ResultResponse>> GetAllResults(CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetAllResultsQuery(), cancellationToken);

        [HttpGet("user")]
        public Task<List<ResultResponse>> GetResultsByUserId(CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetMyResultsQuery(), cancellationToken);

        [HttpGet("{id:int}")]
        public Task<ResultResponse> GetResultById([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetResultByIdQuery(id), cancellationToken);

        [HttpPost]
        public async Task<ActionResult<ResultResponse>> SubmitQuiz([FromBody] SubmitResultRequest request, CancellationToken cancellationToken)
        {
            var result = await _commandDispatcher.SendAsync(new SubmitResultCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetResultById), new { id = result.Id }, result);
        }
    }
}
