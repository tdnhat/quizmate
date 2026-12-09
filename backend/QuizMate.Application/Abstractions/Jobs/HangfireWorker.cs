namespace QuizMate.Application.Abstractions.Jobs;

/// <summary>
/// Base for every Hangfire job class. A job catches its failure, reports it through <see cref="AlertAsync"/>,
/// then rethrows so Hangfire records the failure and retries the job.
/// </summary>
public abstract class HangfireWorker
{
    private readonly IServiceScopeFactory _serviceScopeFactory;

    protected HangfireWorker(IServiceScopeFactory serviceScopeFactory)
    {
        _serviceScopeFactory = serviceScopeFactory;
    }

    /// <summary>Reports a failed execution of <paramref name="jobName"/>. Logs it as an error.</summary>
    public virtual Task AlertAsync(string jobName, string message)
    {
        using var scope = _serviceScopeFactory.CreateScope();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger(GetType());
        logger.LogError("Background job {JobName} failed: {Message}", jobName, message);

        return Task.CompletedTask;
    }
}
