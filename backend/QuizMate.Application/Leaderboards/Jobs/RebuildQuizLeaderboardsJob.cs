using Hangfire;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Leaderboards.Policies;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Leaderboards.Jobs
{
    /// <summary>Rebuilds Redis leaderboards for quizzes with recent submissions.</summary>
    public class RebuildQuizLeaderboardsJob : BaseJob
    {
        private readonly IResultRepository _resultRepository;
        private readonly IQuizLeaderboardRebuilder _rebuilder;
        private readonly TimeProvider _timeProvider;
        private readonly ILogger<RebuildQuizLeaderboardsJob> _logger;

        public RebuildQuizLeaderboardsJob(IResultRepository resultRepository
            , IQuizLeaderboardRebuilder rebuilder
            , TimeProvider timeProvider
            , ILogger<RebuildQuizLeaderboardsJob> logger)
        {
            _resultRepository = resultRepository;
            _rebuilder = rebuilder;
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
                var quizIds = await _resultRepository.ListQuizIdsWithResultsSinceAsync(sinceUtc, cancellationToken);

                var rebuiltCount = 0;
                foreach (var quizId in quizIds)
                {
                    if (await _rebuilder.TryRebuildAsync(quizId, onlyIfMissing: false, cancellationToken))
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
