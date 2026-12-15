using System.Globalization;

namespace QuizMate.Application.Leaderboards
{
    public sealed record LeaderboardScoreEntry(int UserId, double Score);

    /// <summary>What a leaderboard read needs: the top entries, one user's rank and the ranked total.</summary>
    public sealed record LeaderboardSnapshot(IReadOnlyList<LeaderboardScoreEntry> Top, int? UserRank, int TotalCount)
    {
        /// <summary>Builds a snapshot from every entry, in the order the store ranks them.</summary>
        public static LeaderboardSnapshot FromRanked(IReadOnlyList<LeaderboardScoreEntry> ranked, int top, int userId)
        {
            var index = ranked.ToList().FindIndex(entry => entry.UserId == userId);
            return new LeaderboardSnapshot(ranked.Take(top).ToList(), index < 0 ? null : index + 1, ranked.Count);
        }

        /// <summary>The store's order: higher score first, then, like a Redis sorted set read in reverse, the member text descending.</summary>
        public static IReadOnlyList<LeaderboardScoreEntry> Rank(IEnumerable<LeaderboardScoreEntry> entries) =>
            entries.OrderByDescending(entry => entry.Score)
                .ThenByDescending(entry => entry.UserId.ToString(CultureInfo.InvariantCulture), StringComparer.Ordinal)
                .ToList();
    }

    public interface ILeaderboardStore
    {
        Task<bool> AddIfBetterAsync(int quizId, int userId, double score, CancellationToken cancellationToken);
        Task<IReadOnlyList<LeaderboardScoreEntry>> GetTopAsync(int quizId, int count, CancellationToken cancellationToken);

        /// <summary>Reads the top entries, the user's rank and the total in one round trip; null when the leaderboard is not cached.</summary>
        Task<LeaderboardSnapshot?> GetSnapshotAsync(int quizId, int top, int userId, CancellationToken cancellationToken);
        Task<int> GetTotalCountAsync(int quizId, CancellationToken cancellationToken);
        Task<bool> ExistsAsync(int quizId, CancellationToken cancellationToken);
        Task ReplaceAsync(int quizId, IReadOnlyCollection<LeaderboardScoreEntry> entries, CancellationToken cancellationToken);
        Task<IAsyncDisposable?> TryAcquireRebuildLockAsync(int quizId, TimeSpan ttl, CancellationToken cancellationToken);
    }
}
