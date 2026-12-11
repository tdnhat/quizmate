using System.Data;

namespace QuizMate.Domain.Common
{
    public interface IUnitOfWork
    {
        Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);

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
