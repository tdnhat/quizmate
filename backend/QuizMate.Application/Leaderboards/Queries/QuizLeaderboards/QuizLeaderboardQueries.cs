using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.Leaderboards.Requests;
using QuizMate.Contracts.Leaderboards.Responses;

namespace QuizMate.Application.Leaderboards.Queries.QuizLeaderboards
{
    public sealed record GetQuizLeaderboardQuery(int QuizId, GetQuizLeaderboardRequest Request) : IQuery<QuizLeaderboardResponse>;

    internal sealed class GetQuizLeaderboardQueryHandler : IQueryHandler<GetQuizLeaderboardQuery, QuizLeaderboardResponse>
    {
        private readonly IQuizLeaderboardQueryService _quizLeaderboardQueryService;

        public GetQuizLeaderboardQueryHandler(IQuizLeaderboardQueryService quizLeaderboardQueryService)
        {
            _quizLeaderboardQueryService = quizLeaderboardQueryService;
        }

        public Task<QuizLeaderboardResponse> HandleAsync(GetQuizLeaderboardQuery query, CancellationToken cancellationToken) =>
            _quizLeaderboardQueryService.GetAsync(query.QuizId, query.Request, cancellationToken);
    }
}
