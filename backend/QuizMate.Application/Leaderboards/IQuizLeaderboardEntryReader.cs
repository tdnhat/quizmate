using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Leaderboards.Responses;

namespace QuizMate.Application.Leaderboards
{
    /// <summary>Hydrates leaderboard response entries from PostgreSQL using QuizLeaderboardEntryResponse.GetSelection().</summary>
    internal interface IQuizLeaderboardEntryReader : IFeatureService
    {
        Task<Dictionary<int, QuizLeaderboardEntryResponse>> GetByUsersAsync(int quizId
            , IReadOnlyCollection<int> userIds
            , CancellationToken cancellationToken);

        Task<List<QuizLeaderboardEntryResponse>> ListRankedAsync(int quizId
            , IReadOnlyList<LeaderboardScoreEntry> rankedScores
            , CancellationToken cancellationToken);
    }
}
