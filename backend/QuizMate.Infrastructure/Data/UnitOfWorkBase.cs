using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.QuizSessions.Entities;
using QuizMate.Infrastructure.Data.Configurations.QuizSessions;

namespace QuizMate.Infrastructure.Data
{
    /// <summary>
    /// Generic EF Core unit of work bound to <typeparamref name="TContext"/> via <see cref="IDbFactory{TContext}"/>.
    /// Coordinates execution-strategy-safe transactions, domain event dispatching, and PostgreSQL unique constraint translation.
    /// </summary>
    public class UnitOfWorkBase<TContext> : IUnitOfWork
        where TContext : DbContext
    {
        private readonly IDbFactory<TContext> _dbFactory;
        private readonly IDomainEventDispatcher _domainEventDispatcher;
        private readonly IServiceProvider _serviceProvider;

        /// <summary>Unique indexes whose name starts with this prefix enforce a business rule (see QuizReviewConfiguration).</summary>
        private const string BusinessRuleUniqueIndexPrefix = "ux_";

        /// <summary>Rounds of save and dispatch before a chain of domain events counts as a cycle.</summary>
        private const int MaxDomainEventRounds = 5;

        public UnitOfWorkBase(IDbFactory<TContext> dbFactory
            , IDomainEventDispatcher domainEventDispatcher
            , IServiceProvider serviceProvider)
        {
            _dbFactory = dbFactory;
            _domainEventDispatcher = domainEventDispatcher;
            _serviceProvider = serviceProvider;
        }

        protected TContext DbContext => _dbFactory.DbContext;

        /// <summary>
        /// Saves the changes. When tracked entities raised domain events, saves and publishes them in one transaction,
        /// then saves what the handlers changed, so the change and its reactions commit or roll back together.
        /// </summary>
        public async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            if (!HasDomainEvents())
            {
                return await SaveCoreAsync(cancellationToken);
            }

            return await ExecuteTransactionCoreAsync(SaveAndPublishDomainEventsAsync, IsolationLevel.ReadCommitted, cancellationToken, clearTrackingOnRetry: false);
        }

        public Task ExecuteTransactionAsync(
            Func<CancellationToken, Task> action,
            IsolationLevel isolationLevel = IsolationLevel.ReadCommitted,
            CancellationToken cancellationToken = default) =>
            ExecuteTransactionAsync(async ct =>
            {
                await action(ct);
                return true;
            }, isolationLevel, cancellationToken);

        public Task<TResult> ExecuteTransactionAsync<TResult>(
            Func<CancellationToken, Task<TResult>> action,
            IsolationLevel isolationLevel = IsolationLevel.ReadCommitted,
            CancellationToken cancellationToken = default) =>
            ExecuteTransactionCoreAsync(action, isolationLevel, cancellationToken, clearTrackingOnRetry: true);

        private async Task<TResult> ExecuteTransactionCoreAsync<TResult>(
            Func<CancellationToken, Task<TResult>> action,
            IsolationLevel isolationLevel,
            CancellationToken cancellationToken,
            bool clearTrackingOnRetry)
        {
            if (DbContext.Database.CurrentTransaction != null)
            {
                // Already inside a transaction: let the outer scope control commit/rollback.
                return await action(cancellationToken);
            }

            var strategy = DbContext.Database.CreateExecutionStrategy();
            var retrying = false;
            return await strategy.ExecuteAsync(async () =>
            {
                if (retrying && clearTrackingOnRetry)
                {
                    DbContext.ChangeTracker.Clear();
                }
                retrying = true;

                await using var transaction = await DbContext.Database.BeginTransactionAsync(isolationLevel, cancellationToken);
                try
                {
                    var result = await action(cancellationToken);
                    await transaction.CommitAsync(cancellationToken);
                    return result;
                }
                catch
                {
                    await transaction.RollbackAsync(cancellationToken);
                    throw;
                }
            });
        }

        public virtual IRepository<TEntity> Repository<TEntity>() where TEntity : class, IEntityBase =>
            _serviceProvider.GetRequiredService<IRepository<TEntity>>();

        private async Task<int> SaveAndPublishDomainEventsAsync(CancellationToken cancellationToken)
        {
            var saved = 0;
            for (var round = 0; ; round++)
            {
                // Snapshot before saving so deleted entities (detached by SaveChangesAsync) keep their events,
                // and clear only after SaveCoreAsync succeeds so transient retries keep events intact.
                var entitiesWithEvents = GetTrackedEntitiesWithDomainEvents();
                saved += await SaveCoreAsync(cancellationToken);

                var domainEvents = TakeDomainEvents(entitiesWithEvents);
                if (domainEvents.Count == 0)
                {
                    return saved;
                }

                if (round == MaxDomainEventRounds)
                {
                    throw new InvalidOperationException(
                        $"Domain event handlers kept raising events after {MaxDomainEventRounds} rounds; check for a cycle.");
                }

                foreach (var domainEvent in domainEvents)
                {
                    await _domainEventDispatcher.DispatchAsync(domainEvent, cancellationToken);
                }
            }
        }

        private bool HasDomainEvents() =>
            DbContext.ChangeTracker.Entries()
                .Any(entry => entry.Entity is IEntityBase entity && entity.GetDomainEvents().Count > 0);

        private List<IEntityBase> GetTrackedEntitiesWithDomainEvents() =>
            DbContext.ChangeTracker.Entries()
                .Select(entry => entry.Entity)
                .OfType<IEntityBase>()
                .Where(entity => entity.GetDomainEvents().Count > 0)
                .ToList();

        private static List<IDomainEvent> TakeDomainEvents(List<IEntityBase> entities)
        {
            var domainEvents = entities.SelectMany(entity => entity.GetDomainEvents()).ToList();
            foreach (var entity in entities)
            {
                entity.ClearDomainEvents();
            }
            return domainEvents;
        }

        private async Task<int> SaveCoreAsync(CancellationToken cancellationToken)
        {
            try
            {
                return await DbContext.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException ex) when (ex.InnerException is PostgresException
            {
                SqlState: PostgresErrorCodes.UniqueViolation,
            } violation && violation.ConstraintName?.StartsWith(BusinessRuleUniqueIndexPrefix, StringComparison.Ordinal) == true)
            {
                // PostgreSQL truncates the historical answer-index name to 63 bytes.
                var answerIndex = QuizSessionAnswerConfiguration.UniqueAnswerIndex[..63];
                var message = violation.ConstraintName == answerIndex
                    ? QuizSessionParticipant.AlreadyAnsweredMessage
                    : "The change conflicts with an existing record.";
                throw new ConflictException(message);
            }
        }
    }
}
