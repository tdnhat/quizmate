using Hangfire;
using Microsoft.Extensions.Hosting;
using QuizMate.Application.QuizSessions.Jobs;
using QuizMate.Application.QuizSessions.Policies;

namespace QuizMate.Infrastructure.Hangfire;

/// <summary>Registers the recurring jobs at startup. Each job keeps a stable ID, so every instance updates the same schedule.</summary>
public class Bootstrapper : IHostedService
{
    private readonly IRecurringJobManager _recurringJobManager;

    public Bootstrapper(IRecurringJobManager recurringJobManager)
    {
        _recurringJobManager = recurringJobManager;
    }

    public Task StartAsync(CancellationToken cancellationToken)
    {
        _recurringJobManager.AddOrUpdate<CleanAbandonedQuizSessionsJob>(nameof(CleanAbandonedQuizSessionsJob)
            , _ => _.ExecuteAsync(CancellationToken.None)
            , $"*/{QuizSessionLifetime.CleanupIntervalMinutes} * * * *"
            , new RecurringJobOptions { TimeZone = TimeZoneInfo.Utc });

        return Task.CompletedTask;
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
}
