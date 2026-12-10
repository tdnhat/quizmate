using Hangfire;
using QuizMate.Application.Abstractions.Jobs;

namespace QuizMate.Application.Analytics.Jobs
{
    public sealed class UpdateStudentAnalyticsFromResultJob : BaseJob
    {
        private readonly IStudentAnalyticsUpdater _updater;
        private readonly ILogger<UpdateStudentAnalyticsFromResultJob> _logger;

        public UpdateStudentAnalyticsFromResultJob(IStudentAnalyticsUpdater updater
            , ILogger<UpdateStudentAnalyticsFromResultJob> logger)
        {
            _updater = updater;
            _logger = logger;
        }

        [AutomaticRetry(Attempts = 3)]
        public async Task ExecuteAsync(int quizId, int userId, CancellationToken cancellationToken)
        {
            try
            {
                await _updater.UpdateFromLatestResultAsync(quizId, userId, cancellationToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException || !cancellationToken.IsCancellationRequested)
            {
                _logger.LogError(ex
                    , "Background job {JobName} failed for quiz {QuizId} and user {UserId}"
                    , nameof(UpdateStudentAnalyticsFromResultJob)
                    , quizId
                    , userId);
                throw;
            }
        }
    }

    public sealed class UpdateStudentAnalyticsFromSessionJob : BaseJob
    {
        private readonly IStudentAnalyticsUpdater _updater;
        private readonly ILogger<UpdateStudentAnalyticsFromSessionJob> _logger;

        public UpdateStudentAnalyticsFromSessionJob(IStudentAnalyticsUpdater updater
            , ILogger<UpdateStudentAnalyticsFromSessionJob> logger)
        {
            _updater = updater;
            _logger = logger;
        }

        [AutomaticRetry(Attempts = 3)]
        public async Task ExecuteAsync(int quizSessionId, CancellationToken cancellationToken)
        {
            try
            {
                await _updater.UpdateFromSessionAsync(quizSessionId, cancellationToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException || !cancellationToken.IsCancellationRequested)
            {
                _logger.LogError(ex
                    , "Background job {JobName} failed for quiz session {QuizSessionId}"
                    , nameof(UpdateStudentAnalyticsFromSessionJob)
                    , quizSessionId);
                throw;
            }
        }
    }

    public sealed class GenerateParentWeeklyDigestsJob : BaseJob
    {
        private readonly IStudentAnalyticsUpdater _updater;
        private readonly ILogger<GenerateParentWeeklyDigestsJob> _logger;

        public GenerateParentWeeklyDigestsJob(IStudentAnalyticsUpdater updater
            , ILogger<GenerateParentWeeklyDigestsJob> logger)
        {
            _updater = updater;
            _logger = logger;
        }

        [AutomaticRetry(Attempts = 3)]
        public async Task ExecuteAsync(CancellationToken cancellationToken)
        {
            try
            {
                await _updater.GenerateWeeklyDigestsAsync(cancellationToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException || !cancellationToken.IsCancellationRequested)
            {
                _logger.LogError(ex
                    , "Background job {JobName} failed"
                    , nameof(GenerateParentWeeklyDigestsJob));
                throw;
            }
        }
    }
}
