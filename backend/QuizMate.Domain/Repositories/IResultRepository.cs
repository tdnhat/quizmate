using System.Linq.Expressions;
using QuizMate.Domain.Entities;

namespace QuizMate.Domain.Repositories
{
    public interface IResultRepository
    {
        /// <summary>Every result, or only <paramref name="userId"/>'s when given.</summary>
        Task<List<T>> ListAsync<T>(int? userId, Expression<Func<Result, T>> selection, CancellationToken cancellationToken);

        Task<T?> FindByIdAsync<T>(int id, Expression<Func<Result, T>> selection, CancellationToken cancellationToken);

        void Add(Result result);
    }
}
