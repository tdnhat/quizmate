using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.QuizSessions;
using QuizMate.Contracts.QuizSession;

namespace QuizMate.Api.Controllers
{
    [Route("api/quiz-sessions")]
    [ApiController]
    [Authorize]
    public class QuizSessionController : ControllerBase
    {
        private readonly ICommandDispatcher _commands;
        private readonly IQueryDispatcher _queries;

        public QuizSessionController(ICommandDispatcher commands
            , IQueryDispatcher queries)
        {
            _commands = commands;
            _queries = queries;
        }

        [HttpPost]
        public async Task<IActionResult> CreateQuizSession([FromBody] CreateQuizSessionRequestDto request, CancellationToken cancellationToken)
        {
            var session = await _commands.SendAsync(new CreateQuizSessionCommand(request.QuizId), cancellationToken);
            return CreatedAtAction(nameof(GetSessionById), new { id = session.Id }, session);
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetSessionById([FromRoute] int id, CancellationToken cancellationToken) =>
            Ok(await _queries.QueryAsync(new GetQuizSessionQuery(id), cancellationToken));

        [HttpGet("join/{joinCode}")]
        public async Task<IActionResult> GetSessionByJoinCode([FromRoute] string joinCode, CancellationToken cancellationToken) =>
            Ok(await _queries.QueryAsync(new GetQuizSessionByJoinCodeQuery(joinCode), cancellationToken));

        [HttpGet("my-sessions")]
        public async Task<IActionResult> GetMyHostedSessions(CancellationToken cancellationToken) =>
            Ok(await _queries.QueryAsync(new GetHostedQuizSessionsQuery(), cancellationToken));

        [HttpGet("{id:int}/results")]
        public async Task<IActionResult> GetSessionResults([FromRoute] int id, CancellationToken cancellationToken) =>
            Ok(await _queries.QueryAsync(new GetQuizSessionResultsQuery(id), cancellationToken));

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> EndSession([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commands.SendAsync(new EndQuizSessionCommand(id), cancellationToken);
            return NoContent();
        }
    }
}
