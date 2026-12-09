using System.Data.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace QuizMate.Infrastructure.Hangfire;

/// <summary>
/// Flushes the scope's <see cref="BackgroundJobManager"/> when a database transaction commits,
/// and rolls its jobs back when the transaction rolls back.
/// </summary>
internal sealed class TransactionalJobFlushInterceptor : DbTransactionInterceptor
{
    private readonly BackgroundJobManager _backgroundJobManager;

    public TransactionalJobFlushInterceptor(BackgroundJobManager backgroundJobManager)
    {
        _backgroundJobManager = backgroundJobManager;
    }

    public override void TransactionCommitted(DbTransaction transaction, TransactionEndEventData eventData)
    {
        base.TransactionCommitted(transaction, eventData);
        _backgroundJobManager.Flush(eventData.TransactionId);
    }

    public override async Task TransactionCommittedAsync(DbTransaction transaction
        , TransactionEndEventData eventData
        , CancellationToken cancellationToken = default)
    {
        await base.TransactionCommittedAsync(transaction, eventData, cancellationToken);
        _backgroundJobManager.Flush(eventData.TransactionId);
    }

    public override void TransactionRolledBack(DbTransaction transaction, TransactionEndEventData eventData)
    {
        base.TransactionRolledBack(transaction, eventData);
        _backgroundJobManager.Rollback(eventData.TransactionId);
    }

    public override async Task TransactionRolledBackAsync(DbTransaction transaction
        , TransactionEndEventData eventData
        , CancellationToken cancellationToken = default)
    {
        await base.TransactionRolledBackAsync(transaction, eventData, cancellationToken);
        _backgroundJobManager.Rollback(eventData.TransactionId);
    }
}
