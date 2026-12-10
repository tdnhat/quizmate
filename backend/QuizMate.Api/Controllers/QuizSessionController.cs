using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.QuizSessions.Commands.QuizSessions;
using QuizMate.Application.QuizSessions.Queries.QuizSessions;
using QuizMate.Application.QuizSessions.Commands.SessionParticipants;
using QuizMate.Contracts.QuizSessions.Requests;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Api.Controllers
{
    /// <summary>Live session actions use REST. Joining requires the caller’s realtime connection ID.</summary>
    [Route("api/quiz-sessions")]
    [ApiController]
    [Authorize]
    public sealed class QuizSessionController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public QuizSessionController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpPost]
        public async Task<ActionResult<CreateQuizSessionResponse>> CreateQuizSession([FromBody] CreateQuizSessionRequest request, CancellationToken cancellationToken)
        {
            var session = await _commandDispatcher.SendAsync(new CreateQuizSessionCommand(request.QuizId), cancellationToken);
            return CreatedAtAction(nameof(GetSessionById), new { id = session.Id }, session);
        }

        [HttpGet("{id:int}")]
        public Task<QuizSessionDetailsResponse> GetSessionById([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizSessionQuery(id), cancellationToken);

        [HttpGet("by-join-code/{joinCode}")]
        [HttpGet("join/{joinCode}")] // Compatibility route
        public Task<QuizSessionJoinInfoResponse> GetSessionByJoinCode([FromRoute] string joinCode, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizSessionByJoinCodeQuery(joinCode), cancellationToken);

        [HttpGet("mine")]
        [HttpGet("my-sessions")] // Compatibility route
        public Task<List<HostedQuizSessionResponse>> GetMyHostedSessions(CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetHostedQuizSessionsQuery(), cancellationToken);

        [HttpGet("{id:int}/results")]
        public Task<QuizSessionResultResponse> GetSessionResults([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizSessionResultsQuery(id), cancellationToken);

        [HttpPost("{id:int}/join")]
        public Task<JoinQuizSessionResponse> JoinSession([FromRoute] int id, [FromBody] JoinQuizSessionRequest? request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new JoinQuizSessionCommand(id, request?.JoinCode), cancellationToken);

        [HttpPost("{id:int}/start")]
        public async Task<IActionResult> StartSession([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new StartQuizSessionCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpPost("{id:int}/advance-question")]
        [HttpPost("{id:int}/next-question")] // Compatibility route
        public async Task<IActionResult> NextQuestion([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new NextQuestionCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpPost("{id:int}/answers")]
        public Task<SubmitQuizSessionAnswerResponse> SubmitAnswer([FromRoute] int id, [FromBody] SubmitQuizSessionAnswerRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new SubmitQuizSessionAnswerCommand(id, request), cancellationToken);

        /// <summary>Ends the live session and broadcasts standings. Completed sessions return 409.</summary>
        [HttpPost("{id:int}/end")]
        public async Task<IActionResult> EndLiveSession([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new EndLiveQuizSessionCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpPost("{id:int}/close")]
        [HttpDelete("{id:int}")] // Compatibility route
        public async Task<IActionResult> CloseSession([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new EndQuizSessionCommand(id), cancellationToken);
            return NoContent();
        }
    }
}
