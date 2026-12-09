using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.QuizSessions.Jobs;

/// <summary>
/// Recurring job that completes live sessions their host never ended, so they stop accepting participants
/// and release their join code. Clients still connected are not notified.
/// </summary>
public class CleanAbandonedQuizSessionsJob : BaseJob
{
    /// <summary>A session still waiting this long after it was created counts as abandoned.</summary>
    public static readonly TimeSpan WaitingTimeout = TimeSpan.FromHours(2);

    /// <summary>A session still active this long after it started counts as abandoned.</summary>
    public static readonly TimeSpan ActiveTimeout = TimeSpan.FromHours(6);

    private readonly IQuizSessionRepository _quizSessionRepository;
    private readonly TimeProvider _timeProvider;
    private readonly ILogger<CleanAbandonedQuizSessionsJob> _logger;

    public CleanAbandonedQuizSessionsJob(IQuizSessionRepository quizSessionRepository
        , TimeProvider timeProvider
        , ILogger<CleanAbandonedQuizSessionsJob> logger
        , IServiceScopeFactory serviceScopeFactory) : base(serviceScopeFactory)
    {
        _quizSessionRepository = quizSessionRepository;
        _timeProvider = timeProvider;
        _logger = logger;
    }

    public async Task ExecuteAsync(CancellationToken cancellationToken)
    {
        try
        {
            var now = _timeProvider.GetUtcNow().UtcDateTime;
            var completed = await _quizSessionRepository.CompleteAbandonedAsync(now - WaitingTimeout
                , now - ActiveTimeout
                , now
                , cancellationToken);

            if (completed > 0)
            {
                _logger.LogInformation("Completed {Count} abandoned quiz sessions", completed);
            }
        }
        catch (Exception ex)
        {
            await AlertAsync(GetType().Name, ex.Message);
            throw;
        }
    }
}
