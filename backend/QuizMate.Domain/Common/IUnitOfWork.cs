using System.Data;
using System.Data.Common;

namespace QuizMate.Domain.Common
{
    /// <summary>
    /// Transaction and commit boundary for use cases. Tracks changes across the scoped DbContext,
    /// commits atomically, and dispatches domain events inside the transaction.
    /// </summary>
    public interface IUnitOfWork
    {
        /// <summary>Saves all staged changes and dispatches domain events atomically.</summary>
        Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);

        /// <summary>Runs <paramref name="action"/> in a database transaction with retry support, committing only if it completes.</summary>
        Task ExecuteTransactionAsync(
            Func<CancellationToken, Task> action,
            IsolationLevel isolationLevel = IsolationLevel.ReadCommitted,
            CancellationToken cancellationToken = default);

        /// <inheritdoc cref="ExecuteTransactionAsync(Func{CancellationToken, Task}, IsolationLevel, CancellationToken)"/>
        Task<TResult> ExecuteTransactionAsync<TResult>(
            Func<CancellationToken, Task<TResult>> action,
            IsolationLevel isolationLevel = IsolationLevel.ReadCommitted,
            CancellationToken cancellationToken = default);

        /// <summary>The open database transaction of this scope, or null outside a transaction.</summary>
        DbTransaction? GetCurrentTransaction();

        /// <summary>Resolves a generic repository for an entity that does not need a specialized repository.</summary>
        IRepository<TEntity> Repository<TEntity>() where TEntity : class, IEntityBase;
    }
}
