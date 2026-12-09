using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Result;

namespace QuizMate.Application.Results
{
    /// <summary>Every user's results (admin only).</summary>
    public record GetAllResultsQuery : IQuery<List<ResultDto>>;

    public record GetMyResultsQuery : IQuery<List<ResultDto>>;

    public record GetResultByIdQuery(int Id) : IQuery<ResultDto>;

    internal sealed class GetAllResultsHandler : IQueryHandler<GetAllResultsQuery, List<ResultDto>>
    {
        private readonly IResultService _service;

        public GetAllResultsHandler(IResultService service)
        {
            _service = service;
        }

        public Task<List<ResultDto>> HandleAsync(GetAllResultsQuery query, CancellationToken cancellationToken) =>
            _service.ListAllAsync(cancellationToken);
    }

    internal sealed class GetMyResultsHandler : IQueryHandler<GetMyResultsQuery, List<ResultDto>>
    {
        private readonly IResultService _service;

        public GetMyResultsHandler(IResultService service)
        {
            _service = service;
        }

        public Task<List<ResultDto>> HandleAsync(GetMyResultsQuery query, CancellationToken cancellationToken) =>
            _service.ListMineAsync(cancellationToken);
    }

    internal sealed class GetResultByIdHandler : IQueryHandler<GetResultByIdQuery, ResultDto>
    {
        private readonly IResultService _service;

        public GetResultByIdHandler(IResultService service)
        {
            _service = service;
        }

        public Task<ResultDto> HandleAsync(GetResultByIdQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.Id, cancellationToken);
    }
}
