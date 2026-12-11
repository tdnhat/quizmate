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

            var bestResults = await _resultRepo.ListBestByQuizAsync(quizId, cancellationToken);
            var entries = bestResults
                .Select(result => new LeaderboardScoreEntry(result.UserId, LeaderboardRanking.ComputeScore(result)))
                .ToList();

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
    }
}
