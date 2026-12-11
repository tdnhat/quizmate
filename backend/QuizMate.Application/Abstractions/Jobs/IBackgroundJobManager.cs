using System.Linq.Expressions;

namespace QuizMate.Application.Abstractions.Jobs;

public interface IBackgroundJobManager
{
    string Enqueue<T>(Expression<Func<T, Task>> methodCall);
}
