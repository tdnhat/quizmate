using System.Linq.Expressions;
using Hangfire;
using Hangfire.States;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Domain.Common;

namespace QuizMate.Infrastructure.Hangfire;

/// <summary>
/// Scoped <see cref="IBackgroundJobManager"/> bound to the scope's unit of work.
/// <see cref="TransactionalJobFlushInterceptor"/> calls <see cref="Flush"/> and <see cref="Rollback"/>
/// when the scope's database transaction ends.
/// </summary>
public class BackgroundJobManager : IBackgroundJobManager
{
    private readonly List<HangfireJobModel> _deferredJobs = new();
    private readonly List<HangfireJobModel> _scheduledJobs = new();
    private readonly List<string> _deferredDeletedJobIds = new();
    private readonly IBackgroundJobClient _backgroundJobClient;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<BackgroundJobManager> _logger;

    public BackgroundJobManager(IBackgroundJobClient backgroundJobClient
        , IUnitOfWork unitOfWork
        , ILogger<BackgroundJobManager> logger)
    {
        _backgroundJobClient = backgroundJobClient;
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    public string Enqueue<T>(Expression<Func<T, Task>> methodCall)
    {
        if (_unitOfWork.GetCurrentTransaction() == null)
        {
            return _backgroundJobClient.Enqueue(methodCall);
        }

        // Inside a transaction: park the job until the transaction commits
        var jobId = _backgroundJobClient.Schedule(methodCall, DateTimeOffset.MaxValue);
        _deferredJobs.Add(new HangfireJobModel { Id = jobId, Name = GetMethodName(methodCall) });
        return jobId;
    }

    public string ContinueJobWith<T>(string parentJobId, Expression<Func<T, Task>> methodCall)
    {
        var jobId = _backgroundJobClient.ContinueJobWith(parentJobId, methodCall);
        TrackScheduledJob(jobId, methodCall);
        return jobId;
    }

    public string Schedule<T>(Expression<Func<T, Task>> methodCall, TimeSpan delay)
    {
        var jobId = _backgroundJobClient.Schedule(methodCall, delay);
        TrackScheduledJob(jobId, methodCall);
        return jobId;
    }

    public string Schedule<T>(Expression<Func<T, Task>> methodCall, DateTimeOffset enqueueAt)
    {
        var jobId = _backgroundJobClient.Schedule(methodCall, enqueueAt);
        TrackScheduledJob(jobId, methodCall);
        return jobId;
    }

    public void Delete(string jobId)
    {
        if (_unitOfWork.GetCurrentTransaction() == null)
        {
            _backgroundJobClient.Delete(jobId);
        }
        else
        {
            _deferredDeletedJobIds.Add(jobId);
        }
    }

    public void Flush()
    {
        // The transaction has committed: a failure here is only logged, so it neither fails the committed
        // work nor stops the remaining jobs.
        foreach (var job in _deferredJobs)
        {
            RunIgnoringFailure(() => _backgroundJobClient.ChangeState(job.Id, new EnqueuedState()), "enqueue", job);
        }

        foreach (var jobId in _deferredDeletedJobIds.Distinct())
        {
            RunIgnoringFailure(() => _backgroundJobClient.Delete(jobId), "delete", new HangfireJobModel { Id = jobId });
        }

        Clear();
    }

    public void Rollback()
    {
        // A failed delete must not hide the transaction's own error; a deferred job left behind never runs.
        foreach (var job in _deferredJobs.Concat(_scheduledJobs))
        {
            RunIgnoringFailure(() => _backgroundJobClient.Delete(job.Id), "delete", job);
        }

        Clear();
    }

    private void TrackScheduledJob(string jobId, LambdaExpression methodCall)
    {
        // Remember jobs created inside a transaction so a rollback can delete them
        if (_unitOfWork.GetCurrentTransaction() != null)
        {
            _scheduledJobs.Add(new HangfireJobModel { Id = jobId, Name = GetMethodName(methodCall) });
        }
    }

    private void Clear()
    {
        _deferredJobs.Clear();
        _scheduledJobs.Clear();
        _deferredDeletedJobIds.Clear();
    }

    private void RunIgnoringFailure(Action operation, string operationName, HangfireJobModel job)
    {
        try
        {
            operation();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "Could not {Operation} Hangfire job {JobId} ({JobName}) after its transaction ended.",
                operationName,
                job.Id,
                job.Name);
        }
    }

    private static string GetMethodName(LambdaExpression methodCall) =>
        methodCall.Body is MethodCallExpression call
            ? $"{call.Method.DeclaringType?.Name}.{call.Method.Name}"
            : string.Empty;
}
