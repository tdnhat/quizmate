namespace QuizMate.Application.Leaderboards
{
    public sealed record LeaderboardScoreEntry(int UserId, double Score);

    public interface ILeaderboardStore
    {
        Task<bool> AddIfBetterAsync(int quizId, int userId, double score, CancellationToken cancellationToken);
        Task<IReadOnlyList<LeaderboardScoreEntry>> GetTopAsync(int quizId, int count, CancellationToken cancellationToken);
        Task<int?> GetRankAsync(int quizId, int userId, CancellationToken cancellationToken);
        Task<int> GetTotalCountAsync(int quizId, CancellationToken cancellationToken);
        Task<bool> ExistsAsync(int quizId, CancellationToken cancellationToken);
        Task ReplaceAsync(int quizId, IReadOnlyCollection<LeaderboardScoreEntry> entries, CancellationToken cancellationToken);
        Task<IAsyncDisposable?> TryAcquireRebuildLockAsync(int quizId, TimeSpan ttl, CancellationToken cancellationToken);
    }
}
