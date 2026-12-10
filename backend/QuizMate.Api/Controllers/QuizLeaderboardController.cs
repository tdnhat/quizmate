using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Leaderboards.Commands.QuizLeaderboards;
using QuizMate.Application.Leaderboards.Queries.QuizLeaderboards;
using QuizMate.Contracts.Leaderboards.Requests;
using QuizMate.Contracts.Leaderboards.Responses;

namespace QuizMate.Api.Controllers
{
    [ApiController]
    [Route("api/quizzes/{quizId:int}/leaderboard")]
    [Authorize]
    public sealed class QuizLeaderboardController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public QuizLeaderboardController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpGet]
        public Task<QuizLeaderboardResponse> GetLeaderboard([FromRoute] int quizId
            , [FromQuery] GetQuizLeaderboardRequest request
            , CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new GetQuizLeaderboardQuery(quizId, request), cancellationToken);

        [HttpPost("subscription")]
        public async Task<IActionResult> Subscribe([FromRoute] int quizId, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new SubscribeQuizLeaderboardCommand(quizId), cancellationToken);
            return NoContent();
        }

        [HttpDelete("subscription")]
        public async Task<IActionResult> Unsubscribe([FromRoute] int quizId, CancellationToken cancellationToken)
        {
            await _commandDispatcher.SendAsync(new UnsubscribeQuizLeaderboardCommand(quizId), cancellationToken);
            return NoContent();
        }
    }
}
