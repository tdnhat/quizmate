using Hangfire;
using QuizMate.Application.Abstractions.Email;
using QuizMate.Application.Abstractions.Jobs;

namespace QuizMate.Application.Analytics.Jobs
{
    public sealed class ResolvePracticeJob(QuizMate.Domain.Analytics.Repositories.IMistakeEntryRepository mistakes,
        TimeProvider clock) : BaseJob
    {
        [AutomaticRetry(Attempts = 3)]
        public Task ExecuteAsync(int studentId, int entryId, int wrongCount, CancellationToken token) =>
            mistakes.ResolvePracticeAsync(studentId, entryId, wrongCount, clock.GetUtcNow().UtcDateTime, token);
    }

    public sealed class UpdateStudentAnalyticsFromResultJob : BaseJob
    {
        private readonly IStudentAnalyticsManager _studentAnalyticsManager;
        private readonly ILogger<UpdateStudentAnalyticsFromResultJob> _logger;

        public UpdateStudentAnalyticsFromResultJob(IStudentAnalyticsManager studentAnalyticsManager
            , ILogger<UpdateStudentAnalyticsFromResultJob> logger)
        {
            _studentAnalyticsManager = studentAnalyticsManager;
            _logger = logger;
        }

        // Jobs queued before the migration carry a quiz ID. Only drain still-pending work for that student.
        public Task ExecuteAsync(int quizId, int userId, CancellationToken cancellationToken) =>
            ExecuteResultAsync(int.MaxValue, userId, cancellationToken);

        [AutomaticRetry(Attempts = 3)]
        public async Task ExecuteResultAsync(int resultId, int userId, CancellationToken cancellationToken)
        {
            try
            {
                await _studentAnalyticsManager.UpdateThroughResultAsync(resultId, userId, cancellationToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException || !cancellationToken.IsCancellationRequested)
            {
                _logger.LogError(ex
                    , "Background job {JobName} failed for result {ResultId} and user {UserId}"
                    , nameof(UpdateStudentAnalyticsFromResultJob)
                    , resultId
                    , userId);
                throw;
            }
        }
    }

    public sealed class UpdateStudentAnalyticsFromSessionJob : BaseJob
    {
        private readonly IStudentAnalyticsManager _studentAnalyticsManager;
        private readonly ILogger<UpdateStudentAnalyticsFromSessionJob> _logger;

        public UpdateStudentAnalyticsFromSessionJob(IStudentAnalyticsManager studentAnalyticsManager
            , ILogger<UpdateStudentAnalyticsFromSessionJob> logger)
        {
            _studentAnalyticsManager = studentAnalyticsManager;
            _logger = logger;
        }

        [AutomaticRetry(Attempts = 3)]
        public async Task ExecuteAsync(int quizSessionId, CancellationToken cancellationToken)
        {
            try
            {
                await _studentAnalyticsManager.UpdateFromSessionAsync(quizSessionId, cancellationToken);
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

    public sealed class SendWeeklyDigestJob : BaseJob
    {
        private readonly IEmailSendingService _emailSendingService;

        public SendWeeklyDigestJob(IEmailSendingService emailSendingService)
        {
            _emailSendingService = emailSendingService;
        }

        // No global lock: a backlog waiting on one would spend retries before any audit row exists.
        // The audit check and the provider idempotency key dedupe a digest. Scheduling spaces out sends.
        [AutomaticRetry(Attempts = 3)]
        public Task ExecuteAsync(int digestId, CancellationToken cancellationToken) =>
            _emailSendingService.SendWeeklyDigestAsync(digestId, cancellationToken);
    }

    [RecurringJobAttribute("GenerateParentWeeklyDigestsJob", "0 1 * * 1")]
    public sealed class GenerateParentWeeklyDigestsJob : BaseJob
    {
        private readonly IStudentAnalyticsManager _studentAnalyticsManager;
        private readonly ILogger<GenerateParentWeeklyDigestsJob> _logger;

        public GenerateParentWeeklyDigestsJob(IStudentAnalyticsManager studentAnalyticsManager
            , ILogger<GenerateParentWeeklyDigestsJob> logger)
        {
            _studentAnalyticsManager = studentAnalyticsManager;
            _logger = logger;
        }

        [AutomaticRetry(Attempts = 3)]
        public async Task ExecuteAsync(CancellationToken cancellationToken)
        {
            try
            {
                await _studentAnalyticsManager.GenerateWeeklyDigestsAsync(cancellationToken);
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
