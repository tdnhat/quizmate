using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Application.QuizSessions.Queries.QuizSessions
{
    public record GetQuizSessionQuery(int SessionId) : IQuery<QuizSessionDetailsResponse>;

    public record GetQuizSessionByJoinCodeQuery(string JoinCode) : IQuery<QuizSessionJoinInfoResponse>;

    public record GetHostedQuizSessionsQuery : IQuery<List<HostedQuizSessionResponse>>;

    public record GetQuizSessionResultsQuery(int SessionId) : IQuery<QuizSessionResultResponse>;

    public record GetQuizSessionReportQuery(int SessionId) : IQuery<QuizSessionReportResponse>;

    internal sealed class GetQuizSessionQueryHandler : IQueryHandler<GetQuizSessionQuery, QuizSessionDetailsResponse>
    {
        private readonly IQuizSessionQueryService _service;

        public GetQuizSessionQueryHandler(IQuizSessionQueryService service)
        {
            _service = service;
        }

        public Task<QuizSessionDetailsResponse> HandleAsync(GetQuizSessionQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.SessionId, cancellationToken);
    }

    internal sealed class GetQuizSessionByJoinCodeQueryHandler : IQueryHandler<GetQuizSessionByJoinCodeQuery, QuizSessionJoinInfoResponse>
    {
        private readonly IQuizSessionQueryService _service;

        public GetQuizSessionByJoinCodeQueryHandler(IQuizSessionQueryService service)
        {
            _service = service;
        }

        public Task<QuizSessionJoinInfoResponse> HandleAsync(GetQuizSessionByJoinCodeQuery query, CancellationToken cancellationToken) =>
            _service.GetByJoinCodeAsync(query.JoinCode, cancellationToken);
    }

    internal sealed class GetHostedQuizSessionsQueryHandler : IQueryHandler<GetHostedQuizSessionsQuery, List<HostedQuizSessionResponse>>
    {
        private readonly IQuizSessionQueryService _service;

        public GetHostedQuizSessionsQueryHandler(IQuizSessionQueryService service)
        {
            _service = service;
        }

        public Task<List<HostedQuizSessionResponse>> HandleAsync(GetHostedQuizSessionsQuery query, CancellationToken cancellationToken) =>
            _service.ListHostedAsync(cancellationToken);
    }

    internal sealed class GetQuizSessionResultsQueryHandler : IQueryHandler<GetQuizSessionResultsQuery, QuizSessionResultResponse>
    {
        private readonly IQuizSessionQueryService _service;

        public GetQuizSessionResultsQueryHandler(IQuizSessionQueryService service)
        {
            _service = service;
        }

        public Task<QuizSessionResultResponse> HandleAsync(GetQuizSessionResultsQuery query, CancellationToken cancellationToken) =>
            _service.GetResultsAsync(query.SessionId, cancellationToken);
    }

    internal sealed class GetQuizSessionReportQueryHandler : IQueryHandler<GetQuizSessionReportQuery, QuizSessionReportResponse>
    {
        private readonly IQuizSessionQueryService _service;

        public GetQuizSessionReportQueryHandler(IQuizSessionQueryService service)
        {
            _service = service;
        }

        public Task<QuizSessionReportResponse> HandleAsync(GetQuizSessionReportQuery query, CancellationToken cancellationToken) =>
            _service.GetReportAsync(query.SessionId, cancellationToken);
    }
}
