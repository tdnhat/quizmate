using System.Linq.Expressions;

namespace QuizMate.Application.Abstractions.Jobs;

public interface IBackgroundJobManager
{
    /// <summary>Enqueues a job now or defers its execution until the current database transaction commits.</summary>
    string Enqueue<T>(Expression<Func<T, Task>> methodCall);
}
