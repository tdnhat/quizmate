using QuizMate.Application.Leaderboards.Policies;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Leaderboards
{
    internal sealed class QuizLeaderboardManager : IQuizLeaderboardManager
    {
        private readonly IResultRepository _resultRepo;
        private readonly ILeaderboardStore _leaderboardStore;

        public QuizLeaderboardManager(IResultRepository resultRepo
            , ILeaderboardStore leaderboardStore)
        {
            _resultRepo = resultRepo;
            _leaderboardStore = leaderboardStore;
        }

        public async Task<bool> TryRebuildAsync(int quizId, bool onlyIfMissing, CancellationToken cancellationToken)
        {
            await using var rebuildLock = await _leaderboardStore.TryAcquireRebuildLockAsync(quizId
                , QuizLeaderboardDefaults.RebuildLockTtl
                , cancellationToken);
            if (rebuildLock == null)
            {
                return false;
            }

            if (onlyIfMissing && await _leaderboardStore.ExistsAsync(quizId, cancellationToken))
            {
                return true;
            }

            var entries = await ListRankedAsync(quizId, cancellationToken);

            if (onlyIfMissing && entries.Count == 0)
            {
                return true;
            }

            await _leaderboardStore.ReplaceAsync(quizId, entries, cancellationToken);
            return true;
        }

        public async Task<bool> EnsurePopulatedAsync(int quizId, CancellationToken cancellationToken)
        {
            if (await _leaderboardStore.ExistsAsync(quizId, cancellationToken))
            {
                return true;
            }

            if (await TryRebuildAsync(quizId, onlyIfMissing: true, cancellationToken))
            {
                return true;
            }

            for (var attempt = 0; attempt < QuizLeaderboardDefaults.LockWaitMaxAttempts; attempt++)
            {
                await Task.Delay(QuizLeaderboardDefaults.LockWaitInterval, cancellationToken);
                if (await _leaderboardStore.ExistsAsync(quizId, cancellationToken))
                {
                    return true;
                }
            }

            return false;
        }

        public async Task<LeaderboardSnapshot> LoadSnapshotAsync(int quizId, int top, int userId, CancellationToken cancellationToken)
        {
            await using var rebuildLock = await _leaderboardStore.TryAcquireRebuildLockAsync(quizId
                , QuizLeaderboardDefaults.RebuildLockTtl
                , cancellationToken);
            var ranked = await ListRankedAsync(quizId, cancellationToken);

            // Another caller holding the lock is already caching the same ranking.
            if (rebuildLock != null && ranked.Count > 0 && !await _leaderboardStore.ExistsAsync(quizId, cancellationToken))
            {
                await _leaderboardStore.ReplaceAsync(quizId, ranked, cancellationToken);
            }

            return LeaderboardSnapshot.FromRanked(ranked, top, userId);
        }

        private async Task<IReadOnlyList<LeaderboardScoreEntry>> ListRankedAsync(int quizId, CancellationToken cancellationToken)
        {
            var bestResults = await _resultRepo.ListBestByQuizAsync(quizId, cancellationToken);
            return LeaderboardSnapshot.Rank(bestResults
                .Select(result => new LeaderboardScoreEntry(result.UserId, LeaderboardRanking.ComputeScore(result))));
        }
    }
}
