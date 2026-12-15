using Hangfire;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Leaderboards.Policies;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Leaderboards.Jobs
{
    [RecurringJobAttribute("RebuildQuizLeaderboardsJob", "0 * * * *")]
    public class RebuildQuizLeaderboardsJob : BaseJob
    {
        private readonly IResultRepository _resultRepo;
        private readonly IQuizLeaderboardManager _quizLeaderboardManager;
        private readonly TimeProvider _timeProvider;
        private readonly ILogger<RebuildQuizLeaderboardsJob> _logger;

        public RebuildQuizLeaderboardsJob(IResultRepository resultRepo
            , IQuizLeaderboardManager quizLeaderboardManager
            , TimeProvider timeProvider
            , ILogger<RebuildQuizLeaderboardsJob> logger)
        {
            _resultRepo = resultRepo;
            _quizLeaderboardManager = quizLeaderboardManager;
            _timeProvider = timeProvider;
            _logger = logger;
        }

        [AutomaticRetry(Attempts = 0)]
        [DisableConcurrentExecution(timeoutInSeconds: 300)]
        public async Task ExecuteAsync(CancellationToken cancellationToken)
        {
            try
            {
                var now = _timeProvider.GetUtcNow().UtcDateTime;
                var quizIds = await _resultRepo.ListQuizIdsToRebuildAsync(now - QuizLeaderboardDefaults.RecentResultsWindow
                    , now - QuizLeaderboardDefaults.ReleasedExamsWindow
                    , cancellationToken);

                var rebuiltCount = 0;
                foreach (var quizId in quizIds)
                {
                    if (await _quizLeaderboardManager.TryRebuildAsync(quizId, onlyIfMissing: false, cancellationToken))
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
