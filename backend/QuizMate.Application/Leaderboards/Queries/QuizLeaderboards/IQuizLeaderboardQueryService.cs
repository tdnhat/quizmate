using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Leaderboards.Requests;
using QuizMate.Contracts.Leaderboards.Responses;

namespace QuizMate.Application.Leaderboards.Queries.QuizLeaderboards
{
    internal interface IQuizLeaderboardQueryService : IFeatureService
    {
        Task<QuizLeaderboardResponse> GetAsync(int quizId, GetQuizLeaderboardRequest request, CancellationToken cancellationToken);
    }
}
