using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizSession;

namespace QuizMate.Application.QuizSessions
{
    public record GetQuizSessionQuery(int SessionId) : IQuery<QuizSessionDetailsResponse>;

    public record GetQuizSessionByJoinCodeQuery(string JoinCode) : IQuery<QuizSessionJoinInfoResponse>;

    /// <summary>The sessions the current user hosts, newest first.</summary>
    public record GetHostedQuizSessionsQuery : IQuery<List<HostedQuizSessionResponse>>;

    public record GetQuizSessionResultsQuery(int SessionId) : IQuery<QuizSessionResultResponse>;

    internal sealed class GetQuizSessionHandler : IQueryHandler<GetQuizSessionQuery, QuizSessionDetailsResponse>
    {
        private readonly IQuizSessionService _service;

        public GetQuizSessionHandler(IQuizSessionService service)
        {
            _service = service;
        }

        public Task<QuizSessionDetailsResponse> HandleAsync(GetQuizSessionQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.SessionId, cancellationToken);
    }

    internal sealed class GetQuizSessionByJoinCodeHandler : IQueryHandler<GetQuizSessionByJoinCodeQuery, QuizSessionJoinInfoResponse>
    {
        private readonly IQuizSessionService _service;

        public GetQuizSessionByJoinCodeHandler(IQuizSessionService service)
        {
            _service = service;
        }

        public Task<QuizSessionJoinInfoResponse> HandleAsync(GetQuizSessionByJoinCodeQuery query, CancellationToken cancellationToken) =>
            _service.GetByJoinCodeAsync(query.JoinCode, cancellationToken);
    }

    internal sealed class GetHostedQuizSessionsHandler : IQueryHandler<GetHostedQuizSessionsQuery, List<HostedQuizSessionResponse>>
    {
        private readonly IQuizSessionService _service;

        public GetHostedQuizSessionsHandler(IQuizSessionService service)
        {
            _service = service;
        }

        public Task<List<HostedQuizSessionResponse>> HandleAsync(GetHostedQuizSessionsQuery query, CancellationToken cancellationToken) =>
            _service.ListHostedAsync(cancellationToken);
    }

    internal sealed class GetQuizSessionResultsHandler : IQueryHandler<GetQuizSessionResultsQuery, QuizSessionResultResponse>
    {
        private readonly IQuizSessionService _service;

        public GetQuizSessionResultsHandler(IQuizSessionService service)
        {
            _service = service;
        }

        public Task<QuizSessionResultResponse> HandleAsync(GetQuizSessionResultsQuery query, CancellationToken cancellationToken) =>
            _service.GetResultsAsync(query.SessionId, cancellationToken);
    }
}
