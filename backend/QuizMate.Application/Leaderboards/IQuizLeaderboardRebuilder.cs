using QuizMate.Application.Abstractions.Jobs;

namespace QuizMate.Application.Leaderboards
{
    /// <summary>Rebuilds a quiz's Redis leaderboard from PostgreSQL under a distributed lock.</summary>
    public interface IQuizLeaderboardRebuilder : IBackgroundJobService
    {
        /// <summary>Returns false when another worker currently holds the rebuild lock.</summary>
        Task<bool> TryRebuildAsync(int quizId, bool onlyIfMissing, CancellationToken cancellationToken);
    }
}
