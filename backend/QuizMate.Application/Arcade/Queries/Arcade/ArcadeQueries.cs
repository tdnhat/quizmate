using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Arcade;
using QuizMate.Contracts.Common;

namespace QuizMate.Application.Arcade.Queries.Arcade;

internal interface IArcadeQueryService : IFeatureService
{
    Task<TreasureProgressDto> TreasureAsync(CancellationToken ct);
    Task<List<ArcadeTopicResponse>> TopicsAsync(CancellationToken ct);
    Task<ArcadeTopicResponse> TopicAsync(int id, CancellationToken ct);
    Task<ArcadeSessionResponse> SessionAsync(int id, CancellationToken ct);
    Task<ArcadeSummaryResponse> SummaryAsync(int id, CancellationToken ct);
    Task<PagingResult<ArcadeHistoryResponse>> HistoryAsync(int? topicId, int page, int pageSize, CancellationToken ct);
}

public sealed record TopicsArcadeQuery() : IQuery<List<ArcadeTopicResponse>>;

internal sealed class TopicsArcadeQueryHandler(IArcadeQueryService service)
    : IQueryHandler<TopicsArcadeQuery, List<ArcadeTopicResponse>>
{
    public Task<List<ArcadeTopicResponse>> HandleAsync(TopicsArcadeQuery message, CancellationToken ct) =>
        service.TopicsAsync(ct);
}

public sealed record TopicArcadeQuery(int Id) : IQuery<ArcadeTopicResponse>;

internal sealed class TopicArcadeQueryHandler(IArcadeQueryService service)
    : IQueryHandler<TopicArcadeQuery, ArcadeTopicResponse>
{
    public Task<ArcadeTopicResponse> HandleAsync(TopicArcadeQuery message, CancellationToken ct) =>
        service.TopicAsync(message.Id, ct);
}

public sealed record SessionArcadeQuery(int Id) : IQuery<ArcadeSessionResponse>;

internal sealed class SessionArcadeQueryHandler(IArcadeQueryService service)
    : IQueryHandler<SessionArcadeQuery, ArcadeSessionResponse>
{
    public Task<ArcadeSessionResponse> HandleAsync(SessionArcadeQuery message, CancellationToken ct) =>
        service.SessionAsync(message.Id, ct);
}

public sealed record SummaryArcadeQuery(int Id) : IQuery<ArcadeSummaryResponse>;

internal sealed class SummaryArcadeQueryHandler(IArcadeQueryService service)
    : IQueryHandler<SummaryArcadeQuery, ArcadeSummaryResponse>
{
    public Task<ArcadeSummaryResponse> HandleAsync(SummaryArcadeQuery message, CancellationToken ct) =>
        service.SummaryAsync(message.Id, ct);
}

public sealed record HistoryArcadeQuery(int? TopicId, int Page, int PageSize) : IQuery<PagingResult<ArcadeHistoryResponse>>;

internal sealed class HistoryArcadeQueryHandler(IArcadeQueryService service)
    : IQueryHandler<HistoryArcadeQuery, PagingResult<ArcadeHistoryResponse>>
{
    public Task<PagingResult<ArcadeHistoryResponse>> HandleAsync(HistoryArcadeQuery message, CancellationToken ct) =>
        service.HistoryAsync(message.TopicId, message.Page, message.PageSize, ct);
}

public sealed record TreasureQuery : IQuery<TreasureProgressDto>;

internal sealed class TreasureQueryHandler(IArcadeQueryService service)
    : IQueryHandler<TreasureQuery, TreasureProgressDto>
{
    public Task<TreasureProgressDto> HandleAsync(TreasureQuery message, CancellationToken ct) =>
        service.TreasureAsync(ct);
}
