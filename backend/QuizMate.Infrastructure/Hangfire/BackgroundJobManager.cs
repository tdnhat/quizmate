using System.Linq.Expressions;
using Hangfire;
using Hangfire.States;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Hangfire;

internal sealed class BackgroundJobManager : IBackgroundJobManager
{
    private readonly Dictionary<Guid, List<string>> _deferredJobIds = new();
    private readonly IBackgroundJobClient _backgroundJobClient;
    private readonly IDbFactory<ApplicationDbContext> _dbFactory;
    private readonly ILogger<BackgroundJobManager> _logger;

    public BackgroundJobManager(IBackgroundJobClient backgroundJobClient
        , IDbFactory<ApplicationDbContext> dbFactory
        , ILogger<BackgroundJobManager> logger)
    {
        _backgroundJobClient = backgroundJobClient;
        _dbFactory = dbFactory;
        _logger = logger;
    }

    public string Enqueue<T>(Expression<Func<T, Task>> methodCall)
    {
        var transaction = _dbFactory.DbContext.Database.CurrentTransaction;
        if (transaction == null)
        {
            return _backgroundJobClient.Enqueue(methodCall);
        }

        // Keep the job dormant until the transaction interceptor activates or deletes it.
        var jobId = _backgroundJobClient.Schedule(methodCall, DateTimeOffset.MaxValue);
        if (!_deferredJobIds.TryGetValue(transaction.TransactionId, out var jobs))
        {
            jobs = new List<string>();
            _deferredJobIds.Add(transaction.TransactionId, jobs);
        }

        jobs.Add(jobId);
        return jobId;
    }

    public string Schedule<T>(Expression<Func<T, Task>> methodCall, TimeSpan delay)
    {
        if (_dbFactory.DbContext.Database.CurrentTransaction != null)
        {
            // Deferred jobs are released as enqueued, which would drop the delay.
            throw new InvalidOperationException("Delayed jobs must be scheduled after the transaction commits.");
        }

        return _backgroundJobClient.Schedule(methodCall, delay);
    }

    internal void Flush(Guid transactionId) => ChangeDeferredJobsState(transactionId, new EnqueuedState());

    internal void Rollback(Guid transactionId) => ChangeDeferredJobsState(transactionId, new DeletedState());

    private void ChangeDeferredJobsState(Guid transactionId, IState state)
    {
        if (!_deferredJobIds.Remove(transactionId, out var jobIds))
        {
            return;
        }

        foreach (var jobId in jobIds)
        {
            try
            {
                if (!_backgroundJobClient.ChangeState(jobId, state, ScheduledState.StateName))
                {
                    _logger.LogWarning("Could not move Hangfire job {JobId} to {State} after transaction {TransactionId}",
                        jobId, state.Name, transactionId);
                }
            }
            catch (Exception exception)
            {
                _logger.LogError(exception, "Failed to move Hangfire job {JobId} to {State} after transaction {TransactionId}",
                    jobId, state.Name, transactionId);
            }
        }
    }
}
