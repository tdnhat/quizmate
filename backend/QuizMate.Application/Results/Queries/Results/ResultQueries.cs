using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Results.Responses;

namespace QuizMate.Application.Results.Queries.Results
{
    /// <summary>Every user's results (admin only).</summary>
    public record GetAllResultsQuery(PagingRequest Request) : IQuery<PagingResult<ResultResponse>>;

    internal sealed class GetAllResultsQueryHandler
        : IQueryHandler<GetAllResultsQuery, PagingResult<ResultResponse>>
    {
        private readonly IResultQueryService _service;

        public GetAllResultsQueryHandler(IResultQueryService service)
        {
            _service = service;
        }

        public Task<PagingResult<ResultResponse>> HandleAsync(GetAllResultsQuery query, CancellationToken cancellationToken) =>
            _service.ListAllAsync(query.Request, cancellationToken);
    }

    public record GetMyResultsQuery(PagingRequest Request) : IQuery<PagingResult<ResultResponse>>;

    internal sealed class GetMyResultsQueryHandler
        : IQueryHandler<GetMyResultsQuery, PagingResult<ResultResponse>>
    {
        private readonly IResultQueryService _service;

        public GetMyResultsQueryHandler(IResultQueryService service)
        {
            _service = service;
        }

        public Task<PagingResult<ResultResponse>> HandleAsync(GetMyResultsQuery query, CancellationToken cancellationToken) =>
            _service.ListMineAsync(query.Request, cancellationToken);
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
