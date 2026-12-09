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
        public async Task<ActionResult<CreateQuizSessionResponse>> CreateQuizSession([FromBody] CreateQuizSessionRequestDto request, CancellationToken cancellationToken)
        {
            var session = await _commands.SendAsync(new CreateQuizSessionCommand(request.QuizId), cancellationToken);
            return CreatedAtAction(nameof(GetSessionById), new { id = session.Id }, session);
        }

        [HttpGet("{id:int}")]
        public Task<QuizSessionDetailsResponse> GetSessionById([FromRoute] int id, CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetQuizSessionQuery(id), cancellationToken);

        [HttpGet("join/{joinCode}")]
        public Task<QuizSessionJoinInfoResponse> GetSessionByJoinCode([FromRoute] string joinCode, CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetQuizSessionByJoinCodeQuery(joinCode), cancellationToken);

        [HttpGet("my-sessions")]
        public Task<List<HostedQuizSessionResponse>> GetMyHostedSessions(CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetHostedQuizSessionsQuery(), cancellationToken);

        [HttpGet("{id:int}/results")]
        public Task<QuizSessionResultResponse> GetSessionResults([FromRoute] int id, CancellationToken cancellationToken) =>
            _queries.QueryAsync(new GetQuizSessionResultsQuery(id), cancellationToken);

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> EndSession([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commands.SendAsync(new EndQuizSessionCommand(id), cancellationToken);
            return NoContent();
        }
    }
}
