namespace QuizMate.Application.Abstractions.BackgroundJobs;

public interface IBackgroundJobScheduler
{
    string Enqueue<TJob, TArguments>(TArguments arguments) where TJob : BackgroundJob<TArguments>;

    string Schedule<TJob, TArguments>(TArguments arguments, DateTimeOffset enqueueAt)
        where TJob : BackgroundJob<TArguments>;

    bool Delete(string jobId);

    void AddOrUpdateRecurring<TJob, TArguments>(
        string recurringJobId, TArguments arguments, string cronExpression, TimeZoneInfo? timeZone = null)
        where TJob : BackgroundJob<TArguments>;

    void RemoveRecurring(string recurringJobId);
}
