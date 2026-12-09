using System.Transactions;
using Hangfire;
using Hangfire.Common;
using QuizMate.Application.Abstractions.BackgroundJobs;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.BackgroundJobs;

internal sealed class HangfireBackgroundJobScheduler : IBackgroundJobScheduler
{
    private readonly IBackgroundJobClient _client;
    private readonly IRecurringJobManager _recurringJobs;
    private readonly IDbFactory<ApplicationDbContext> _dbFactory;

    public HangfireBackgroundJobScheduler(
        IBackgroundJobClient client, IRecurringJobManager recurringJobs, IDbFactory<ApplicationDbContext> dbFactory)
    {
        _client = client;
        _recurringJobs = recurringJobs;
        _dbFactory = dbFactory;
    }

    public string Enqueue<TJob, TArguments>(TArguments arguments) where TJob : BackgroundJob<TArguments>
    {
        EnsureOutsideTransaction();
        return _client.Enqueue<TJob>(job => job.ExecuteAsync(arguments, CancellationToken.None));
    }

    public string Schedule<TJob, TArguments>(TArguments arguments, DateTimeOffset enqueueAt)
        where TJob : BackgroundJob<TArguments>
    {
        EnsureOutsideTransaction();
        return _client.Schedule<TJob>(job => job.ExecuteAsync(arguments, CancellationToken.None), enqueueAt);
    }

    public bool Delete(string jobId)
    {
        EnsureOutsideTransaction();
        return _client.Delete(jobId);
    }

    public void AddOrUpdateRecurring<TJob, TArguments>(
        string recurringJobId, TArguments arguments, string cronExpression, TimeZoneInfo? timeZone = null)
        where TJob : BackgroundJob<TArguments>
    {
        EnsureOutsideTransaction();
        var job = Job.FromExpression<TJob>(worker => worker.ExecuteAsync(arguments, CancellationToken.None));
        var options = new RecurringJobOptions { TimeZone = timeZone ?? TimeZoneInfo.Utc };
        _recurringJobs.AddOrUpdate(recurringJobId, job, cronExpression, options);
    }

    public void RemoveRecurring(string recurringJobId)
    {
        EnsureOutsideTransaction();
        _recurringJobs.RemoveIfExists(recurringJobId);
    }

    private void EnsureOutsideTransaction()
    {
        if (Transaction.Current != null || _dbFactory.DbContext.Database.CurrentTransaction != null)
        {
            throw new InvalidOperationException("Schedule background jobs after the database transaction commits.");
        }
    }
}
