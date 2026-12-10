using Hangfire;
using Microsoft.Extensions.Hosting;
using QuizMate.Application.Analytics.Jobs;
using QuizMate.Application.Leaderboards.Jobs;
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

        _recurringJobManager.AddOrUpdate<RebuildQuizLeaderboardsJob>(nameof(RebuildQuizLeaderboardsJob)
            , _ => _.ExecuteAsync(CancellationToken.None)
            , Cron.Hourly()
            , new RecurringJobOptions { TimeZone = TimeZoneInfo.Utc });

        _recurringJobManager.AddOrUpdate<GenerateParentWeeklyDigestsJob>(nameof(GenerateParentWeeklyDigestsJob)
            , _ => _.ExecuteAsync(CancellationToken.None)
            , Cron.Weekly(DayOfWeek.Monday, 1)
            , new RecurringJobOptions { TimeZone = TimeZoneInfo.Utc });

        return Task.CompletedTask;
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
}
