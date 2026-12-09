using System.Linq.Expressions;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;

namespace QuizMate.Domain.Repositories
{
    public interface IResultRepository : IRepository<Result>
    {
        /// <summary>Every result, or only <paramref name="userId"/>'s when given.</summary>
        Task<List<T>> ListAsync<T>(int? userId, Expression<Func<Result, T>> selection, CancellationToken cancellationToken);

        /// <summary>Finds a result by id, restricted to <paramref name="userId"/> when given.</summary>
        Task<T?> FindByIdAsync<T>(int id, int? userId, Expression<Func<Result, T>> selection, CancellationToken cancellationToken);

        Task<bool> ExistsAsync(int id, CancellationToken cancellationToken);
    }
}
