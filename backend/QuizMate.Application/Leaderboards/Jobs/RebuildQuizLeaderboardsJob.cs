using Hangfire;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Leaderboards.Policies;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Leaderboards.Jobs
{
    /// <summary>Rebuilds Redis leaderboards for quizzes with recent results.</summary>
    public class RebuildQuizLeaderboardsJob : BaseJob
    {
        private readonly IResultRepository resultRepo;
        private readonly IQuizLeaderboardManager _leaderboardManager;
        private readonly TimeProvider _timeProvider;
        private readonly ILogger<RebuildQuizLeaderboardsJob> _logger;

        public RebuildQuizLeaderboardsJob(IResultRepository resultRepo
            , IQuizLeaderboardManager leaderboardManager
            , TimeProvider timeProvider
            , ILogger<RebuildQuizLeaderboardsJob> logger)
        {
            _resultRepo = resultRepo;
            _leaderboardManager = leaderboardManager;
            _timeProvider = timeProvider;
            _logger = logger;
        }

        [AutomaticRetry(Attempts = 0)]
        [DisableConcurrentExecution(timeoutInSeconds: 300)]
        public async Task ExecuteAsync(CancellationToken cancellationToken)
        {
            try
            {
                var sinceUtc = _timeProvider.GetUtcNow().UtcDateTime - QuizLeaderboardDefaults.RecentResultsWindow;
                var quizIds = await _resultRepo.ListQuizIdsWithResultsSinceAsync(sinceUtc, cancellationToken);

                var rebuiltCount = 0;
                foreach (var quizId in quizIds)
                {
                    if (await _leaderboardManager.TryRebuildAsync(quizId, onlyIfMissing: false, cancellationToken))
                    {
                        rebuiltCount++;
                    }
                }

                if (rebuiltCount > 0)
                {
                    _logger.LogInformation("Rebuilt {Count} quiz leaderboards", rebuiltCount);
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException || !cancellationToken.IsCancellationRequested)
            {
                _logger.LogError(ex, "Background job {JobName} failed", nameof(RebuildQuizLeaderboardsJob));
                throw;
            }
        }
    }
}
