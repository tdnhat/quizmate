using System.Linq.Expressions;
using QuizMate.Domain.Entities;

namespace QuizMate.Domain.Repositories
{
    public interface IResultRepository
    {
        /// <summary>Every result, or only <paramref name="userId"/>'s when given.</summary>
        Task<List<T>> ListAsync<T>(string? userId, Expression<Func<Result, T>> selection, CancellationToken cancellationToken);

        /// <summary>Finds a result by id, restricted to <paramref name="userId"/> when given.</summary>
        Task<T?> FindByIdAsync<T>(string id, string? userId, Expression<Func<Result, T>> selection, CancellationToken cancellationToken);

        Task<bool> ExistsAsync(string id, CancellationToken cancellationToken);

        void Add(Result result);
    }
}
