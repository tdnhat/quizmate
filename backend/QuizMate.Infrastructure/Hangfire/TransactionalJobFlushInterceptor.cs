using System.Data.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;
using QuizMate.Application.Abstractions.Jobs;

namespace QuizMate.Infrastructure.Hangfire;

/// <summary>
/// Flushes the scope's <see cref="IBackgroundJobManager"/> when a database transaction commits,
/// and rolls its jobs back when the transaction rolls back.
/// </summary>
public class TransactionalJobFlushInterceptor : DbTransactionInterceptor
{
    private readonly IBackgroundJobManager _backgroundJobManager;

    public TransactionalJobFlushInterceptor(IBackgroundJobManager backgroundJobManager)
    {
        _backgroundJobManager = backgroundJobManager;
    }

    public override void TransactionCommitted(DbTransaction transaction, TransactionEndEventData eventData)
    {
        base.TransactionCommitted(transaction, eventData);
        _backgroundJobManager.Flush();
    }

    public override async Task TransactionCommittedAsync(DbTransaction transaction
        , TransactionEndEventData eventData
        , CancellationToken cancellationToken = default)
    {
        await base.TransactionCommittedAsync(transaction, eventData, cancellationToken);
        _backgroundJobManager.Flush();
    }

    public override void TransactionRolledBack(DbTransaction transaction, TransactionEndEventData eventData)
    {
        base.TransactionRolledBack(transaction, eventData);
        _backgroundJobManager.Rollback();
    }

    public override async Task TransactionRolledBackAsync(DbTransaction transaction
        , TransactionEndEventData eventData
        , CancellationToken cancellationToken = default)
    {
        await base.TransactionRolledBackAsync(transaction, eventData, cancellationToken);
        _backgroundJobManager.Rollback();
    }
}
