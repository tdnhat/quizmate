using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Arcade;
using QuizMate.Contracts.Common;

namespace QuizMate.Application.Arcade.Queries.Arcade
{
    internal interface IArcadeQueryService : IFeatureService
    {
        Task<TreasureProgressDto> TreasureAsync(CancellationToken ct);
        Task<List<ArcadeTopicResponse>> TopicsAsync(CancellationToken cancellationToken);
        Task<ArcadeTopicResponse> TopicAsync(int id, CancellationToken cancellationToken);
        Task<ArcadeSessionResponse> SessionAsync(int id, CancellationToken cancellationToken);
        Task<ArcadeSummaryResponse> SummaryAsync(int id, CancellationToken cancellationToken);
        Task<PagingResult<ArcadeHistoryResponse>> HistoryAsync(ArcadeHistoryRequest request, CancellationToken cancellationToken);
    }

    public sealed record TopicsArcadeQuery() : IQuery<List<ArcadeTopicResponse>>;

    internal sealed class TopicsArcadeQueryHandler
        : IQueryHandler<TopicsArcadeQuery, List<ArcadeTopicResponse>>
    {
        private readonly IArcadeQueryService _arcadeQueryService;

        public TopicsArcadeQueryHandler(IArcadeQueryService arcadeQueryService)
        {
            _arcadeQueryService = arcadeQueryService;
        }

        public Task<List<ArcadeTopicResponse>> HandleAsync(TopicsArcadeQuery message, CancellationToken cancellationToken) =>
            _arcadeQueryService.TopicsAsync(cancellationToken);
    }

    public sealed record TopicArcadeQuery(int Id) : IQuery<ArcadeTopicResponse>;

    internal sealed class TopicArcadeQueryHandler
        : IQueryHandler<TopicArcadeQuery, ArcadeTopicResponse>
    {
        private readonly IArcadeQueryService _arcadeQueryService;

        public TopicArcadeQueryHandler(IArcadeQueryService arcadeQueryService)
        {
            _arcadeQueryService = arcadeQueryService;
        }

        public Task<ArcadeTopicResponse> HandleAsync(TopicArcadeQuery message, CancellationToken cancellationToken) =>
            _arcadeQueryService.TopicAsync(message.Id, cancellationToken);
    }

    public sealed record SessionArcadeQuery(int Id) : IQuery<ArcadeSessionResponse>;

    internal sealed class SessionArcadeQueryHandler
        : IQueryHandler<SessionArcadeQuery, ArcadeSessionResponse>
    {
        private readonly IArcadeQueryService _arcadeQueryService;

        public SessionArcadeQueryHandler(IArcadeQueryService arcadeQueryService)
        {
            _arcadeQueryService = arcadeQueryService;
        }

        public Task<ArcadeSessionResponse> HandleAsync(SessionArcadeQuery message, CancellationToken cancellationToken) =>
            _arcadeQueryService.SessionAsync(message.Id, cancellationToken);
    }

    public sealed record SummaryArcadeQuery(int Id) : IQuery<ArcadeSummaryResponse>;

    internal sealed class SummaryArcadeQueryHandler
        : IQueryHandler<SummaryArcadeQuery, ArcadeSummaryResponse>
    {
        private readonly IArcadeQueryService _arcadeQueryService;

        public SummaryArcadeQueryHandler(IArcadeQueryService arcadeQueryService)
        {
            _arcadeQueryService = arcadeQueryService;
        }

        public Task<ArcadeSummaryResponse> HandleAsync(SummaryArcadeQuery message, CancellationToken cancellationToken) =>
            _arcadeQueryService.SummaryAsync(message.Id, cancellationToken);
    }

    public sealed record HistoryArcadeQuery(ArcadeHistoryRequest Request) : IQuery<PagingResult<ArcadeHistoryResponse>>;

    internal sealed class HistoryArcadeQueryHandler
        : IQueryHandler<HistoryArcadeQuery, PagingResult<ArcadeHistoryResponse>>
    {
        private readonly IArcadeQueryService _arcadeQueryService;

        public HistoryArcadeQueryHandler(IArcadeQueryService arcadeQueryService)
        {
            _arcadeQueryService = arcadeQueryService;
        }

        public Task<PagingResult<ArcadeHistoryResponse>> HandleAsync(HistoryArcadeQuery message, CancellationToken cancellationToken) =>
            _arcadeQueryService.HistoryAsync(message.Request, cancellationToken);
    }

    public sealed record TreasureQuery : IQuery<TreasureProgressDto>;

    internal sealed class TreasureQueryHandler(IArcadeQueryService service)
        : IQueryHandler<TreasureQuery, TreasureProgressDto>
    {
        public Task<TreasureProgressDto> HandleAsync(TreasureQuery message, CancellationToken ct) =>
            service.TreasureAsync(ct);
    }
}
