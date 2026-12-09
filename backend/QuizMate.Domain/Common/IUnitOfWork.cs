using System.Data;

namespace QuizMate.Domain.Common
{
    public interface IUnitOfWork
    {
        Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);

        /// <summary>
        /// Runs <paramref name="action"/> in a database transaction, committing only if it completes.
        /// Load and stage changes inside the action because a retry starts with a clear change tracker.
        /// </summary>
        Task ExecuteTransactionAsync(
            Func<CancellationToken, Task> action,
            IsolationLevel isolationLevel = IsolationLevel.ReadCommitted,
            CancellationToken cancellationToken = default);

        Task<TResult> ExecuteTransactionAsync<TResult>(
            Func<CancellationToken, Task<TResult>> action,
            IsolationLevel isolationLevel = IsolationLevel.ReadCommitted,
            CancellationToken cancellationToken = default);

        IRepository<TEntity> Repository<TEntity>() where TEntity : class, IEntityBase;
    }
}
