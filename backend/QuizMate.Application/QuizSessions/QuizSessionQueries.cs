using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizSession;

namespace QuizMate.Application.QuizSessions
{
    public record GetQuizSessionQuery(string SessionId) : IQuery<QuizSessionDetailsDto>;

    public record GetQuizSessionByJoinCodeQuery(string JoinCode) : IQuery<QuizSessionJoinInfoDto>;

    /// <summary>The sessions the current user hosts, newest first.</summary>
    public record GetHostedQuizSessionsQuery : IQuery<List<HostedQuizSessionDto>>;

    public record GetQuizSessionResultsQuery(string SessionId) : IQuery<QuizSessionResultDto>;

    internal sealed class GetQuizSessionHandler(QuizSessionService service) : IQueryHandler<GetQuizSessionQuery, QuizSessionDetailsDto>
    {
        public Task<QuizSessionDetailsDto> HandleAsync(GetQuizSessionQuery query, CancellationToken cancellationToken) =>
            service.GetByIdAsync(query.SessionId, cancellationToken);
    }

    internal sealed class GetQuizSessionByJoinCodeHandler(QuizSessionService service) : IQueryHandler<GetQuizSessionByJoinCodeQuery, QuizSessionJoinInfoDto>
    {
        public Task<QuizSessionJoinInfoDto> HandleAsync(GetQuizSessionByJoinCodeQuery query, CancellationToken cancellationToken) =>
            service.GetByJoinCodeAsync(query.JoinCode, cancellationToken);
    }

    internal sealed class GetHostedQuizSessionsHandler(QuizSessionService service) : IQueryHandler<GetHostedQuizSessionsQuery, List<HostedQuizSessionDto>>
    {
        public Task<List<HostedQuizSessionDto>> HandleAsync(GetHostedQuizSessionsQuery query, CancellationToken cancellationToken) =>
            service.ListHostedAsync(cancellationToken);
    }

    internal sealed class GetQuizSessionResultsHandler(QuizSessionService service) : IQueryHandler<GetQuizSessionResultsQuery, QuizSessionResultDto>
    {
        public Task<QuizSessionResultDto> HandleAsync(GetQuizSessionResultsQuery query, CancellationToken cancellationToken) =>
            service.GetResultsAsync(query.SessionId, cancellationToken);
    }
}
