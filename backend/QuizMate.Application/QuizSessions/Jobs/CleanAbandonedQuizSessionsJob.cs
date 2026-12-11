using Hangfire;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.QuizSessions.Policies;
using QuizMate.Domain.QuizSessions.Repositories;

namespace QuizMate.Application.QuizSessions.Jobs;

/// <summary>Releases abandoned join codes without notifying connected clients.</summary>
public class CleanAbandonedQuizSessionsJob : BaseJob
{
    private readonly IQuizSessionRepository quizSessionRepo;
    private readonly TimeProvider _timeProvider;
    private readonly ILogger<CleanAbandonedQuizSessionsJob> _logger;

    public CleanAbandonedQuizSessionsJob(IQuizSessionRepository quizSessionRepo
        , TimeProvider timeProvider
        , ILogger<CleanAbandonedQuizSessionsJob> logger)
    {
        _quizSessionRepo = quizSessionRepo;
        _timeProvider = timeProvider;
        _logger = logger;
    }

    /// <summary>The next scheduled run handles any sessions left by a failed run.</summary>
    [AutomaticRetry(Attempts = 0)]
    [DisableConcurrentExecution(timeoutInSeconds: 60)]
    public async Task ExecuteAsync(CancellationToken cancellationToken)
    {
        try
        {
            var now = _timeProvider.GetUtcNow().UtcDateTime;
            var completed = await _quizSessionRepo.CompleteAbandonedAsync(now - QuizSessionLifetime.WaitingTimeout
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
