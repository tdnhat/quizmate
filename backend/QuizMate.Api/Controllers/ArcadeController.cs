using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Arcade.Commands.Arcade;
using QuizMate.Application.Arcade.Queries.Arcade;
using QuizMate.Contracts.Arcade;
using QuizMate.Contracts.Common;
using QuizMate.Domain.Constants;

namespace QuizMate.Api.Controllers;

[ApiController]
[Route("api/arcade")]
public sealed class ArcadeController(ICommandDispatcher commands, IQueryDispatcher queries) : ControllerBase
{
    [HttpGet("treasure-island")]
    [Authorize(Roles = RoleNames.Student)]
    public Task<TreasureProgressDto> Treasure(CancellationToken ct) =>
        queries.QueryAsync(new TreasureQuery(), ct);

    [HttpPut("treasure-island")]
    [Authorize(Roles = RoleNames.Student)]
    public Task<int> SaveTreasure(CancellationToken ct, TreasureProgressDto request) =>
        commands.SendAsync(new SaveTreasureCommand(request), ct);

    [HttpPost("challenges/import")]
    [Authorize(Roles = RoleNames.Admin)]
    public Task<int> Import(CancellationToken ct, ImportArcadeRequest request) =>
        commands.SendAsync(new ImportArcadeCommand(request), ct);

    [HttpPost("sessions")]
    [Authorize(Roles = RoleNames.Student)]
    public Task<int> Start(CancellationToken ct, StartArcadeRequest request) =>
        commands.SendAsync(new StartArcadeCommand(request), ct);

    [HttpPost("sessions/{id:int}/answers")]
    [Authorize(Roles = RoleNames.Student)]
    public Task<ArcadeFeedbackResponse> Check(CancellationToken ct, int id, CheckArcadeRequest request) =>
        commands.SendAsync(new CheckArcadeCommand(id, request), ct);

    [HttpPost("sessions/{id:int}/retry")]
    [Authorize(Roles = RoleNames.Student)]
    public Task<int> Retry(CancellationToken ct, int id) =>
        commands.SendAsync(new RetryArcadeCommand(id), ct);

    [HttpPost("sessions/{id:int}/finish")]
    [Authorize(Roles = RoleNames.Student)]
    public Task<int> Finish(CancellationToken ct, int id) =>
        commands.SendAsync(new FinishArcadeCommand(id), ct);

    [HttpGet("topics")]
    [Authorize(Roles = RoleNames.Student)]
    public Task<List<ArcadeTopicResponse>> Topics(CancellationToken ct) =>
        queries.QueryAsync(new TopicsArcadeQuery(), ct);

    [HttpGet("topics/{id:int}")]
    [Authorize(Roles = RoleNames.Student)]
    public Task<ArcadeTopicResponse> Topic(CancellationToken ct, int id) =>
        queries.QueryAsync(new TopicArcadeQuery(id), ct);

    [HttpGet("sessions/{id:int}")]
    [Authorize(Roles = RoleNames.Student)]
    public Task<ArcadeSessionResponse> Session(CancellationToken ct, int id) =>
        queries.QueryAsync(new SessionArcadeQuery(id), ct);

    [HttpGet("sessions/{id:int}/summary")]
    [Authorize(Roles = RoleNames.Student)]
    public Task<ArcadeSummaryResponse> Summary(CancellationToken ct, int id) =>
        queries.QueryAsync(new SummaryArcadeQuery(id), ct);

    [HttpGet("history")]
    [Authorize(Roles = RoleNames.Student)]
    public Task<PagingResult<ArcadeHistoryResponse>> History(CancellationToken ct, int? topicId, int page = 1, int pageSize = 20) =>
        queries.QueryAsync(new HistoryArcadeQuery(topicId, page, pageSize), ct);
}
