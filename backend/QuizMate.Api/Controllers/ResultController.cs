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
        public async Task<IActionResult> GetAllResults(CancellationToken cancellationToken) =>
            Ok(await _queries.QueryAsync(new GetAllResultsQuery(), cancellationToken));

        [HttpGet("user")]
        public async Task<IActionResult> GetResultsByUserId(CancellationToken cancellationToken) =>
            Ok(await _queries.QueryAsync(new GetMyResultsQuery(), cancellationToken));

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetResultById([FromRoute] int id, CancellationToken cancellationToken) =>
            Ok(await _queries.QueryAsync(new GetResultByIdQuery(id), cancellationToken));

        [HttpPost]
        public async Task<IActionResult> SubmitQuiz([FromBody] CreateResultRequestDto request, CancellationToken cancellationToken)
        {
            var result = await _commands.SendAsync(new SubmitResultCommand(request), cancellationToken);
            return CreatedAtAction(nameof(GetResultById), new { id = result.Id }, result);
        }
    }
}
