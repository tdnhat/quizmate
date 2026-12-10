using QuizMate.Application.Abstractions.Jobs;

namespace QuizMate.Application.Leaderboards
{
    /// <summary>Rebuilds a quiz's Redis leaderboard from PostgreSQL under a distributed lock.</summary>
    public interface IQuizLeaderboardRebuilder : IBackgroundJobService
    {
        /// <summary>Returns false when another worker currently holds the rebuild lock.</summary>
        Task<bool> TryRebuildAsync(int quizId, bool onlyIfMissing, CancellationToken cancellationToken);

        /// <summary>
        /// Makes sure the Redis leaderboard exists, rebuilding it when missing or briefly waiting
        /// for a concurrent rebuild. Returns false when it is still missing after the wait.
        /// </summary>
        Task<bool> EnsurePopulatedAsync(int quizId, CancellationToken cancellationToken);
    }
}
