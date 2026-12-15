using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Arcade.Commands.Arcade;
using QuizMate.Application.Arcade.Queries.Arcade;
using QuizMate.Contracts.Arcade;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Constants;

namespace QuizMate.Api.Controllers
{
    [ApiController]
    [Route("api/arcade")]
    public sealed class ArcadeController : ControllerBase
    {
        private readonly ICommandDispatcher _commandDispatcher;
        private readonly IQueryDispatcher _queryDispatcher;

        public ArcadeController(ICommandDispatcher commandDispatcher
            , IQueryDispatcher queryDispatcher)
        {
            _commandDispatcher = commandDispatcher;
            _queryDispatcher = queryDispatcher;
        }

        [HttpGet("treasure-island")]
        [Authorize(Roles = RoleNames.Student)]
        public Task<TreasureProgressDto> Treasure(CancellationToken ct) =>
            _queryDispatcher.QueryAsync(new TreasureQuery(), ct);

        [HttpPut("treasure-island")]
        [Authorize(Roles = RoleNames.Student)]
        public Task<int> SaveTreasure(TreasureProgressDto request, CancellationToken ct) =>
            _commandDispatcher.SendAsync(new SaveTreasureCommand(request), ct);

        [HttpPost("challenges/import")]
        [Authorize(Roles = RoleNames.Admin)]
        public Task<int> Import(ImportArcadeRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new ImportArcadeCommand(request), cancellationToken);

        [HttpPost("sessions")]
        [Authorize(Roles = RoleNames.Student)]
        public Task<int> Start(StartArcadeRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new StartArcadeCommand(request), cancellationToken);

        [HttpPost("sessions/{id:int}/answers")]
        [Authorize(Roles = RoleNames.Student)]
        public Task<ArcadeFeedbackResponse> Check(int id, CheckArcadeRequest request, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new CheckArcadeCommand(id, request), cancellationToken);

        [HttpPost("sessions/{id:int}/retry")]
        [Authorize(Roles = RoleNames.Student)]
        public Task<int> Retry(int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new RetryArcadeCommand(id), cancellationToken);

        [HttpPost("sessions/{id:int}/finish")]
        [Authorize(Roles = RoleNames.Student)]
        public Task<int> Finish(int id, CancellationToken cancellationToken) =>
            _commandDispatcher.SendAsync(new FinishArcadeCommand(id), cancellationToken);

        [HttpGet("topics")]
        [Authorize(Roles = RoleNames.Student)]
        public Task<List<ArcadeTopicResponse>> Topics(CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new TopicsArcadeQuery(), cancellationToken);

        [HttpGet("topics/{id:int}")]
        [Authorize(Roles = RoleNames.Student)]
        public Task<ArcadeTopicResponse> Topic(int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new TopicArcadeQuery(id), cancellationToken);

        [HttpGet("sessions/{id:int}")]
        [Authorize(Roles = RoleNames.Student)]
        public Task<ArcadeSessionResponse> Session(int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new SessionArcadeQuery(id), cancellationToken);

        [HttpGet("sessions/{id:int}/summary")]
        [Authorize(Roles = RoleNames.Student)]
        public Task<ArcadeSummaryResponse> Summary(int id, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new SummaryArcadeQuery(id), cancellationToken);

        [HttpGet("history")]
        [Authorize(Roles = RoleNames.Student)]
        public Task<PagingResult<ArcadeHistoryResponse>> History([FromQuery] ArcadeHistoryRequest request, CancellationToken cancellationToken) =>
            _queryDispatcher.QueryAsync(new HistoryArcadeQuery(request), cancellationToken);
    }
}
