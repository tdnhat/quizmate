using QuizMate.Application.Abstractions.Jobs;

namespace QuizMate.Application.Leaderboards
{
    public interface IQuizLeaderboardManager : IBackgroundJobService
    {
        Task<bool> TryRebuildAsync(int quizId, bool onlyIfMissing, CancellationToken cancellationToken);

        /// <summary>For writers: waits briefly for a rebuild another caller holds, so a lone score never stands in for the leaderboard.</summary>
        Task<bool> EnsurePopulatedAsync(int quizId, CancellationToken cancellationToken);

        /// <summary>For readers of a leaderboard that is not cached: ranks from the database and caches the result when no rebuild is running, without waiting.</summary>
        Task<LeaderboardSnapshot> LoadSnapshotAsync(int quizId, int top, int userId, CancellationToken cancellationToken);
    }
}
