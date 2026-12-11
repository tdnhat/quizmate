using Hangfire;
using QuizMate.Application.Abstractions.Jobs;

namespace QuizMate.Application.Analytics.Jobs
{
    public sealed class UpdateStudentAnalyticsFromResultJob : BaseJob
    {
        private readonly IStudentAnalyticsManager _analyticsManager;
        private readonly ILogger<UpdateStudentAnalyticsFromResultJob> _logger;

        public UpdateStudentAnalyticsFromResultJob(IStudentAnalyticsManager analyticsManager
            , ILogger<UpdateStudentAnalyticsFromResultJob> logger)
        {
            _analyticsManager = analyticsManager;
            _logger = logger;
        }

        [AutomaticRetry(Attempts = 3)]
        public async Task ExecuteAsync(int quizId, int userId, CancellationToken cancellationToken)
        {
            try
            {
                await _analyticsManager.UpdateFromLatestResultAsync(quizId, userId, cancellationToken);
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
        private readonly IStudentAnalyticsManager _analyticsManager;
        private readonly ILogger<UpdateStudentAnalyticsFromSessionJob> _logger;

        public UpdateStudentAnalyticsFromSessionJob(IStudentAnalyticsManager analyticsManager
            , ILogger<UpdateStudentAnalyticsFromSessionJob> logger)
        {
            _analyticsManager = analyticsManager;
            _logger = logger;
        }

        [AutomaticRetry(Attempts = 3)]
        public async Task ExecuteAsync(int quizSessionId, CancellationToken cancellationToken)
        {
            try
            {
                await _analyticsManager.UpdateFromSessionAsync(quizSessionId, cancellationToken);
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
        private readonly IStudentAnalyticsManager _analyticsManager;
        private readonly ILogger<GenerateParentWeeklyDigestsJob> _logger;

        public GenerateParentWeeklyDigestsJob(IStudentAnalyticsManager analyticsManager
            , ILogger<GenerateParentWeeklyDigestsJob> logger)
        {
            _analyticsManager = analyticsManager;
            _logger = logger;
        }

        [AutomaticRetry(Attempts = 3)]
        public async Task ExecuteAsync(CancellationToken cancellationToken)
        {
            try
            {
                await _analyticsManager.GenerateWeeklyDigestsAsync(cancellationToken);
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
