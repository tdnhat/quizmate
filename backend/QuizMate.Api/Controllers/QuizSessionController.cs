using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Api.Infrastructure;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.QuizSessions.Commands.QuizSessions;
using QuizMate.Application.QuizSessions.Queries.QuizSessions;
using QuizMate.Application.QuizSessions.Queries.QuizSessionReports;
using QuizMate.Application.QuizSessions.Commands.SessionParticipants;
using QuizMate.Contracts.QuizSessions.Requests;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Api.Controllers
{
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
        public async Task<ActionResult<int>> CreateQuizSession([FromBody] CreateQuizSessionRequest request, CancellationToken cancellationToken)
        {
            var id = await _commandDispatcher.SendAsync(new CreateQuizSessionCommand(request.QuizId, request.ClassroomId), cancellationToken);
            return CreatedAtAction(nameof(GetSessionById), new { id }, id);
        }

        [Authorize(Policy = AuthPolicies.UserOrGuestSession)]
        [HttpGet("{id:int}")]
        public Task<QuizSessionDetailsResponse> GetSessionById([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizSessionQuery(id), cancellationToken);

        [AllowAnonymous]
        [HttpGet("by-join-code/{joinCode}")]
        public Task<QuizSessionJoinResponse> GetSessionByJoinCode([FromRoute] string joinCode, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizSessionByJoinCodeQuery(joinCode), cancellationToken);

        [AllowAnonymous]
        [HttpPost("{id:int}/guest-tokens")]
        public Task<CreateGuestSessionTokenResponse> CreateGuestSessionToken([FromRoute] int id
            , [FromBody] CreateGuestSessionTokenRequest request
            , CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new CreateGuestSessionTokenCommand(id, request.JoinCode, request.DisplayName), cancellationToken);

        [HttpGet("mine")]
        public Task<List<HostedQuizSessionResponse>> GetMyHostedSessions(CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetHostedQuizSessionsQuery(), cancellationToken);

        [Authorize(Policy = AuthPolicies.UserOrGuestSession)]
        [HttpGet("{id:int}/results")]
        public Task<QuizSessionResultResponse> GetSessionResults([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizSessionResultsQuery(id), cancellationToken);

        [Authorize(Policy = AuthPolicies.UserOrGuestSession)]
        [HttpGet("{id:int}/questions/{questionId:int}/answer-key")]
        public Task<QuizSessionAnswerKeyResponse> GetAnswerKey([FromRoute] int id, [FromRoute] int questionId, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizSessionAnswerKeyQuery(id, questionId), cancellationToken);

        [HttpGet("{id:int}/report")]
        public Task<QuizSessionReportResponse> GetSessionReport([FromRoute] int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizSessionReportQuery(id), cancellationToken);

        [Authorize(Policy = AuthPolicies.UserOrGuestSession)]
        [HttpPost("{id:int}/join")]
        public Task<JoinQuizSessionResponse> JoinSession([FromRoute] int id, [FromBody] JoinQuizSessionRequest? request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new JoinQuizSessionCommand(id, request?.JoinCode), cancellationToken);

        [HttpPost("{id:int}/host-subscription")]
        public Task<SubscribeQuizSessionHostResponse> SubscribeHost([FromRoute] int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new SubscribeQuizSessionHostCommand(id), cancellationToken);

        [HttpPost("{id:int}/start")]
        public async Task<IActionResult> StartSession([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new StartQuizSessionCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpPost("{id:int}/advance-question")]
        public async Task<IActionResult> NextQuestion([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new NextQuestionCommand(id), cancellationToken);
            return NoContent();
        }

        [Authorize(Policy = AuthPolicies.UserOrGuestSession)]
        [HttpPost("{id:int}/answers")]
        public Task<SubmitQuizSessionAnswerResponse> SubmitAnswer([FromRoute] int id, [FromBody] SubmitQuizSessionAnswerRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new SubmitQuizSessionAnswerCommand(id, request), cancellationToken);

        [HttpPost("{id:int}/end")]
        public async Task<IActionResult> EndLiveSession([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new EndLiveQuizSessionCommand(id), cancellationToken);
            return NoContent();
        }

        [HttpPost("{id:int}/close")]
        public async Task<IActionResult> CloseSession([FromRoute] int id, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new EndQuizSessionCommand(id), cancellationToken);
            return NoContent();
        }
    }
}
