using System.Linq.Expressions;

namespace QuizMate.Application.Abstractions.Jobs;

/// <summary>
/// Creates and removes Hangfire jobs for the current scope's database transaction.
/// Outside a transaction a call reaches Hangfire at once. Inside one, an enqueued job waits until the transaction
/// commits, and jobs created during the transaction are deleted if it rolls back.
/// </summary>
public interface IBackgroundJobManager
{
    /// <summary>Enqueues the job, or defers it until the current transaction commits.</summary>
    string Enqueue<T>(Expression<Func<T, Task>> methodCall);

    /// <summary>Runs the job after <paramref name="parentJobId"/> finishes.</summary>
    string ContinueJobWith<T>(string parentJobId, Expression<Func<T, Task>> methodCall);

    string Schedule<T>(Expression<Func<T, Task>> methodCall, TimeSpan delay);

    string Schedule<T>(Expression<Func<T, Task>> methodCall, DateTimeOffset enqueueAt);

    /// <summary>Deletes the job, or defers the deletion until the current transaction commits.</summary>
    void Delete(string jobId);

    /// <summary>Enqueues the deferred jobs and applies deferred deletions. Called when the transaction commits.</summary>
    void Flush();

    /// <summary>Deletes the jobs created during the transaction. Called when the transaction rolls back.</summary>
    void Rollback();
}
