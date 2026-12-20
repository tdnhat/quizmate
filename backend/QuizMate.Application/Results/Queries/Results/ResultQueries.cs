using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;

namespace QuizMate.Application.Results.Queries.Results
{
    public record GetAllResultsQuery(ListAllResultsRequest Request) : IQuery<PagingResult<ResultSummaryResponse>>;

    internal sealed class GetAllResultsQueryHandler
        : IQueryHandler<GetAllResultsQuery, PagingResult<ResultSummaryResponse>>
    {
        private readonly IResultQueryService _resultQueryService;

        public GetAllResultsQueryHandler(IResultQueryService resultQueryService)
        {
            _resultQueryService = resultQueryService;
        }

        public Task<PagingResult<ResultSummaryResponse>> HandleAsync(GetAllResultsQuery query, CancellationToken cancellationToken) =>
            _resultQueryService.ListAllAsync(query.Request, cancellationToken);
    }

    public record GetMyResultsQuery(PagingRequest Request) : IQuery<PagingResult<ResultSummaryResponse>>;

    internal sealed class GetMyResultsQueryHandler
        : IQueryHandler<GetMyResultsQuery, PagingResult<ResultSummaryResponse>>
    {
        private readonly IResultQueryService _resultQueryService;

        public GetMyResultsQueryHandler(IResultQueryService resultQueryService)
        {
            _resultQueryService = resultQueryService;
        }

        public Task<PagingResult<ResultSummaryResponse>> HandleAsync(GetMyResultsQuery query, CancellationToken cancellationToken) =>
            _resultQueryService.ListMineAsync(query.Request, cancellationToken);
    }

    public record GetResultByIdQuery(int Id) : IQuery<ResultResponse>;

    internal sealed class GetResultByIdQueryHandler
        : IQueryHandler<GetResultByIdQuery, ResultResponse>
    {
        private readonly IResultQueryService _resultQueryService;

        public GetResultByIdQueryHandler(IResultQueryService resultQueryService)
        {
            _resultQueryService = resultQueryService;
        }

        public Task<ResultResponse> HandleAsync(GetResultByIdQuery query, CancellationToken cancellationToken) =>
            _resultQueryService.GetByIdAsync(query.Id, cancellationToken);
    }

    public record GetResultSubmissionStatusQuery(Guid ClientSubmissionId) : IQuery<ResultSubmissionStatusResponse>;

    internal sealed class GetResultSubmissionStatusQueryHandler
        : IQueryHandler<GetResultSubmissionStatusQuery, ResultSubmissionStatusResponse>
    {
        private readonly IResultQueryService _resultQueryService;

        public GetResultSubmissionStatusQueryHandler(IResultQueryService resultQueryService)
        {
            _resultQueryService = resultQueryService;
        }

        public Task<ResultSubmissionStatusResponse> HandleAsync(GetResultSubmissionStatusQuery query, CancellationToken cancellationToken) =>
            _resultQueryService.GetSubmissionStatusAsync(query.ClientSubmissionId, cancellationToken);
    }
}
