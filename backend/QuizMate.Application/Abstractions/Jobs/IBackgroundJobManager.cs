using System.Linq.Expressions;

namespace QuizMate.Application.Abstractions.Jobs;

public interface IBackgroundJobManager
{
    string Enqueue<T>(Expression<Func<T, Task>> methodCall);

    /// <summary>Schedules a job after a delay. Call it only outside a database transaction.</summary>
    string Schedule<T>(Expression<Func<T, Task>> methodCall, TimeSpan delay);
}
