using Hangfire;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.QuizSessions.Policies;
using QuizMate.Domain.QuizSessions.Repositories;

namespace QuizMate.Application.QuizSessions.Jobs;

/// <summary>
/// Recurring job that completes live sessions their host never ended, so they stop accepting participants
/// and release their join code. Clients still connected are not notified.
/// </summary>
public class CleanAbandonedQuizSessionsJob : BaseJob
{
    private readonly IQuizSessionRepository _quizSessionRepository;
    private readonly TimeProvider _timeProvider;
    private readonly ILogger<CleanAbandonedQuizSessionsJob> _logger;

    public CleanAbandonedQuizSessionsJob(IQuizSessionRepository quizSessionRepository
        , TimeProvider timeProvider
        , ILogger<CleanAbandonedQuizSessionsJob> logger)
    {
        _quizSessionRepository = quizSessionRepository;
        _timeProvider = timeProvider;
        _logger = logger;
    }

    /// <summary>
    /// Runs every 15 minutes. A failed run is not retried, since the next one does the same work, and two servers
    /// never run it at once.
    /// </summary>
    [AutomaticRetry(Attempts = 0)]
    [DisableConcurrentExecution(timeoutInSeconds: 60)]
    public async Task ExecuteAsync(CancellationToken cancellationToken)
    {
        try
        {
            var now = _timeProvider.GetUtcNow().UtcDateTime;
            var completed = await _quizSessionRepository.CompleteAbandonedAsync(now - QuizSessionLifetime.WaitingTimeout
                , now - QuizSessionLifetime.ActiveTimeout
                , now
                , cancellationToken);

            if (completed > 0)
            {
                _logger.LogInformation("Completed {Count} abandoned quiz sessions", completed);
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException || !cancellationToken.IsCancellationRequested)
        {
            _logger.LogError(ex, "Background job {JobName} failed", nameof(CleanAbandonedQuizSessionsJob));
            throw;
        }
    }
}
