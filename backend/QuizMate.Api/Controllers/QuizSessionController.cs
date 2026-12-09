using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.QuizSessions;
using QuizMate.Application.QuizSessions.Commands.SessionParticipants;
using QuizMate.Contracts.QuizSession;
using QuizMate.Contracts.QuizSessions.Requests;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Api.Controllers
{
    /// <summary>
    /// Quiz sessions. The live controls (join, start, next question, answer, end) change the session over REST and
    /// push the change to its realtime connections; join needs the caller's connection in the Ws-Connection-Id header.
    /// </summary>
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

        [HttpPost("{id:int}/join")]
        public Task<JoinQuizSessionResponse> JoinSession([FromRoute] int id, [FromBody] JoinQuizSessionRequest? request, CancellationToken cancellationToken) =>
            _commands.SendAsync(new JoinQuizSessionCommand(id, request?.JoinCode), cancellationToken);

        [HttpPost("{id:int}/start")]
        public async Task<IActionResult> StartSession([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commands.SendAsync(new StartQuizSessionCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpPost("{id:int}/next-question")]
        public async Task<IActionResult> NextQuestion([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commands.SendAsync(new NextQuestionCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpPost("{id:int}/answers")]
        public Task<AnswerResultDto> SubmitAnswer([FromRoute] int id, [FromBody] SubmitQuizSessionAnswerRequest request, CancellationToken cancellationToken) =>
            _commands.SendAsync(new SubmitQuizSessionAnswerCommand(id, request), cancellationToken);

        /// <summary>Ends a live session from the host controls and pushes the final standings; a completed session is rejected.</summary>
        [HttpPost("{id:int}/end")]
        public async Task<IActionResult> EndLiveSession([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commands.SendAsync(new EndLiveQuizSessionCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> EndSession([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commands.SendAsync(new EndQuizSessionCommand(id), cancellationToken);
            return NoContent();
        }
    }
}
