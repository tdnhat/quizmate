using QuizMate.Application.Leaderboards.Policies;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Leaderboards
{
    internal sealed class QuizLeaderboardRebuilder : IQuizLeaderboardRebuilder
    {
        private readonly IResultRepository _resultRepository;
        private readonly ILeaderboardStore _leaderboardStore;

        public QuizLeaderboardRebuilder(IResultRepository resultRepository
            , ILeaderboardStore leaderboardStore)
        {
            _resultRepository = resultRepository;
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

            var bestResults = await _resultRepository.ListBestByQuizAsync(quizId, cancellationToken);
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
    }
}
