namespace QuizMate.Application.Abstractions.Jobs;

/// <summary>
/// Base for QuizMate jobs. Every concrete subclass is registered as scoped, and Hangfire resolves it
/// in a new DI scope for each execution.
/// </summary>
public abstract class BaseJob : HangfireWorker
{
    protected BaseJob(IServiceScopeFactory serviceScopeFactory) : base(serviceScopeFactory)
    {
    }
}
