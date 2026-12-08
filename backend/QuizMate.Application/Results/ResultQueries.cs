using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Result;

namespace QuizMate.Application.Results
{
    /// <summary>Every user's results (admin only).</summary>
    public record GetAllResultsQuery : IQuery<List<ResultDto>>;

    public record GetMyResultsQuery : IQuery<List<ResultDto>>;

    public record GetResultByIdQuery(string Id) : IQuery<ResultDto>;

    internal sealed class GetAllResultsHandler(ResultService service) : IQueryHandler<GetAllResultsQuery, List<ResultDto>>
    {
        public Task<List<ResultDto>> HandleAsync(GetAllResultsQuery query, CancellationToken cancellationToken) =>
            service.ListAllAsync(cancellationToken);
    }

    internal sealed class GetMyResultsHandler(ResultService service) : IQueryHandler<GetMyResultsQuery, List<ResultDto>>
    {
        public Task<List<ResultDto>> HandleAsync(GetMyResultsQuery query, CancellationToken cancellationToken) =>
            service.ListMineAsync(cancellationToken);
    }

    internal sealed class GetResultByIdHandler(ResultService service) : IQueryHandler<GetResultByIdQuery, ResultDto>
    {
        public Task<ResultDto> HandleAsync(GetResultByIdQuery query, CancellationToken cancellationToken) =>
            service.GetByIdAsync(query.Id, cancellationToken);
    }
}
