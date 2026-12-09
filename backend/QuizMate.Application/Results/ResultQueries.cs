using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Result;

namespace QuizMate.Application.Results
{
    /// <summary>Every user's results (admin only).</summary>
    public record GetAllResultsQuery : IQuery<List<ResultResponse>>;

    public record GetMyResultsQuery : IQuery<List<ResultResponse>>;

    public record GetResultByIdQuery(int Id) : IQuery<ResultResponse>;

    internal sealed class GetAllResultsHandler : IQueryHandler<GetAllResultsQuery, List<ResultResponse>>
    {
        private readonly IResultService _service;

        public GetAllResultsHandler(IResultService service)
        {
            _service = service;
        }

        public Task<List<ResultResponse>> HandleAsync(GetAllResultsQuery query, CancellationToken cancellationToken) =>
            _service.ListAllAsync(cancellationToken);
    }

    internal sealed class GetMyResultsHandler : IQueryHandler<GetMyResultsQuery, List<ResultResponse>>
    {
        private readonly IResultService _service;

        public GetMyResultsHandler(IResultService service)
        {
            _service = service;
        }

        public Task<List<ResultResponse>> HandleAsync(GetMyResultsQuery query, CancellationToken cancellationToken) =>
            _service.ListMineAsync(cancellationToken);
    }

    internal sealed class GetResultByIdHandler : IQueryHandler<GetResultByIdQuery, ResultResponse>
    {
        private readonly IResultService _service;

        public GetResultByIdHandler(IResultService service)
        {
            _service = service;
        }

        public Task<ResultResponse> HandleAsync(GetResultByIdQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.Id, cancellationToken);
    }
}
