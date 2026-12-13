using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Application.QuizSessions.Queries.QuizSessions
{
    public record GetQuizSessionQuery(int SessionId) : IQuery<QuizSessionDetailsResponse>;

    public record GetQuizSessionByJoinCodeQuery(string JoinCode) : IQuery<QuizSessionJoinResponse>;

    public record GetHostedQuizSessionsQuery : IQuery<List<HostedQuizSessionResponse>>;

    public record GetQuizSessionResultsQuery(int SessionId) : IQuery<QuizSessionResultResponse>;

    public record GetQuizSessionAnswerKeyQuery(int SessionId, int QuestionId) : IQuery<QuizSessionAnswerKeyResponse>;

    internal sealed class GetQuizSessionAnswerKeyQueryHandler : IQueryHandler<GetQuizSessionAnswerKeyQuery, QuizSessionAnswerKeyResponse>
    {
        private readonly IQuizSessionQueryService _quizSessionQueryService;

        public GetQuizSessionAnswerKeyQueryHandler(IQuizSessionQueryService quizSessionQueryService)
        {
            _quizSessionQueryService = quizSessionQueryService;
        }

        public Task<QuizSessionAnswerKeyResponse> HandleAsync(GetQuizSessionAnswerKeyQuery query, CancellationToken cancellationToken) =>
            _quizSessionQueryService.GetAnswerKeyAsync(query.SessionId, query.QuestionId, cancellationToken);
    }

    internal sealed class GetQuizSessionQueryHandler : IQueryHandler<GetQuizSessionQuery, QuizSessionDetailsResponse>
    {
        private readonly IQuizSessionQueryService _quizSessionQueryService;

        public GetQuizSessionQueryHandler(IQuizSessionQueryService quizSessionQueryService)
        {
            _quizSessionQueryService = quizSessionQueryService;
        }

        public Task<QuizSessionDetailsResponse> HandleAsync(GetQuizSessionQuery query, CancellationToken cancellationToken) =>
            _quizSessionQueryService.GetByIdAsync(query.SessionId, cancellationToken);
    }

    internal sealed class GetQuizSessionByJoinCodeQueryHandler : IQueryHandler<GetQuizSessionByJoinCodeQuery, QuizSessionJoinResponse>
    {
        private readonly IQuizSessionQueryService _quizSessionQueryService;

        public GetQuizSessionByJoinCodeQueryHandler(IQuizSessionQueryService quizSessionQueryService)
        {
            _quizSessionQueryService = quizSessionQueryService;
        }

        public Task<QuizSessionJoinResponse> HandleAsync(GetQuizSessionByJoinCodeQuery query, CancellationToken cancellationToken) =>
            _quizSessionQueryService.GetByJoinCodeAsync(query.JoinCode, cancellationToken);
    }

    internal sealed class GetHostedQuizSessionsQueryHandler : IQueryHandler<GetHostedQuizSessionsQuery, List<HostedQuizSessionResponse>>
    {
        private readonly IQuizSessionQueryService _quizSessionQueryService;

        public GetHostedQuizSessionsQueryHandler(IQuizSessionQueryService quizSessionQueryService)
        {
            _quizSessionQueryService = quizSessionQueryService;
        }

        public Task<List<HostedQuizSessionResponse>> HandleAsync(GetHostedQuizSessionsQuery query, CancellationToken cancellationToken) =>
            _quizSessionQueryService.ListHostedAsync(cancellationToken);
    }

    internal sealed class GetQuizSessionResultsQueryHandler : IQueryHandler<GetQuizSessionResultsQuery, QuizSessionResultResponse>
    {
        private readonly IQuizSessionQueryService _quizSessionQueryService;

        public GetQuizSessionResultsQueryHandler(IQuizSessionQueryService quizSessionQueryService)
        {
            _quizSessionQueryService = quizSessionQueryService;
        }

        public Task<QuizSessionResultResponse> HandleAsync(GetQuizSessionResultsQuery query, CancellationToken cancellationToken) =>
            _quizSessionQueryService.GetResultsAsync(query.SessionId, cancellationToken);
    }
}
