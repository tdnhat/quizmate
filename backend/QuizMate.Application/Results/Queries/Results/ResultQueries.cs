using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Results.Responses;

namespace QuizMate.Application.Results.Queries.Results
{
    /// <summary>Every user's results (admin only).</summary>
    public record GetAllResultsQuery : IQuery<List<ResultResponse>>;

    internal sealed class GetAllResultsQueryHandler
        : IQueryHandler<GetAllResultsQuery, List<ResultResponse>>
    {
        private readonly IResultQueryService _service;

        public GetAllResultsQueryHandler(IResultQueryService service)
        {
            _service = service;
        }

        public Task<List<ResultResponse>> HandleAsync(GetAllResultsQuery query, CancellationToken cancellationToken) =>
            _service.ListAllAsync(cancellationToken);
    }

    public record GetMyResultsQuery : IQuery<List<ResultResponse>>;

    internal sealed class GetMyResultsQueryHandler
        : IQueryHandler<GetMyResultsQuery, List<ResultResponse>>
    {
        private readonly IResultQueryService _service;

        public GetMyResultsQueryHandler(IResultQueryService service)
        {
            _service = service;
        }

        public Task<List<ResultResponse>> HandleAsync(GetMyResultsQuery query, CancellationToken cancellationToken) =>
            _service.ListMineAsync(cancellationToken);
    }

    public record GetResultByIdQuery(int Id) : IQuery<ResultResponse>;

    internal sealed class GetResultByIdQueryHandler
        : IQueryHandler<GetResultByIdQuery, ResultResponse>
    {
        private readonly IResultQueryService _service;

        public GetResultByIdQueryHandler(IResultQueryService service)
        {
            _service = service;
        }

        public Task<ResultResponse> HandleAsync(GetResultByIdQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.Id, cancellationToken);
    }
}
