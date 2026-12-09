using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Results;
using QuizMate.Contracts.Result;

namespace QuizMate.Api.Controllers
{
    [Route("api/results")]
    [ApiController]
    [Authorize]
    public class ResultController : ControllerBase
    {
        private readonly ICommandDispatcher _commands;
        private readonly IQueryDispatcher _queries;

        public ResultController(ICommandDispatcher commands
            , IQueryDispatcher queries)
        {
            _commands = commands;
            _queries = queries;
        }

        [HttpGet]
        [Authorize(Roles = "Admin")]
        public Task<List<ResultResponse>> GetAllResults(CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetAllResultsQuery(), cancellationToken);

        [HttpGet("user")]
        public Task<List<ResultResponse>> GetResultsByUserId(CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetMyResultsQuery(), cancellationToken);

        [HttpGet("{id:int}")]
        public Task<ResultResponse> GetResultById([FromRoute] int id, CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetResultByIdQuery(id), cancellationToken);

        [HttpPost]
        public async Task<ActionResult<ResultResponse>> SubmitQuiz([FromBody] CreateResultRequestDto request, CancellationToken cancellationToken)
        {
            var result = await _commands.SendAsync(new SubmitResultCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetResultById), new { id = result.Id }, result);
        }
    }
}
