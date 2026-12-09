using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizSession;

namespace QuizMate.Application.QuizSessions
{
    public record GetQuizSessionQuery(int SessionId) : IQuery<QuizSessionDetailsDto>;

    public record GetQuizSessionByJoinCodeQuery(string JoinCode) : IQuery<QuizSessionJoinInfoDto>;

    /// <summary>The sessions the current user hosts, newest first.</summary>
    public record GetHostedQuizSessionsQuery : IQuery<List<HostedQuizSessionDto>>;

    public record GetQuizSessionResultsQuery(int SessionId) : IQuery<QuizSessionResultDto>;

    internal sealed class GetQuizSessionHandler : IQueryHandler<GetQuizSessionQuery, QuizSessionDetailsDto>
    {
        private readonly IQuizSessionService _service;

        public GetQuizSessionHandler(IQuizSessionService service)
        {
            _service = service;
        }

        public Task<QuizSessionDetailsDto> HandleAsync(GetQuizSessionQuery query, CancellationToken cancellationToken) =>
            _service.GetByIdAsync(query.SessionId, cancellationToken);
    }

    internal sealed class GetQuizSessionByJoinCodeHandler : IQueryHandler<GetQuizSessionByJoinCodeQuery, QuizSessionJoinInfoDto>
    {
        private readonly IQuizSessionService _service;

        public GetQuizSessionByJoinCodeHandler(IQuizSessionService service)
        {
            _service = service;
        }

        public Task<QuizSessionJoinInfoDto> HandleAsync(GetQuizSessionByJoinCodeQuery query, CancellationToken cancellationToken) =>
            _service.GetByJoinCodeAsync(query.JoinCode, cancellationToken);
    }

    internal sealed class GetHostedQuizSessionsHandler : IQueryHandler<GetHostedQuizSessionsQuery, List<HostedQuizSessionDto>>
    {
        private readonly IQuizSessionService _service;

        public GetHostedQuizSessionsHandler(IQuizSessionService service)
        {
            _service = service;
        }

        public Task<List<HostedQuizSessionDto>> HandleAsync(GetHostedQuizSessionsQuery query, CancellationToken cancellationToken) =>
            _service.ListHostedAsync(cancellationToken);
    }

    internal sealed class GetQuizSessionResultsHandler : IQueryHandler<GetQuizSessionResultsQuery, QuizSessionResultDto>
    {
        private readonly IQuizSessionService _service;

        public GetQuizSessionResultsHandler(IQuizSessionService service)
        {
            _service = service;
        }

        public Task<QuizSessionResultDto> HandleAsync(GetQuizSessionResultsQuery query, CancellationToken cancellationToken) =>
            _service.GetResultsAsync(query.SessionId, cancellationToken);
    }
}
