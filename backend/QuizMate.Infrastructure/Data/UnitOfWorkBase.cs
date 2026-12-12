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
    public class UnitOfWorkBase<TContext> : IUnitOfWork
        where TContext : DbContext
    {
        private readonly IDbFactory<TContext> _dbFactory;
        private readonly IDomainEventDispatcher _domainEventDispatcher;
        private readonly IServiceProvider _serviceProvider;

        // Unique violations on ux_ indexes map to conflicts.
        private const string BusinessRuleUniqueIndexPrefix = "ux_";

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
                // The outer transaction controls commit or rollback.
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
                catch (Exception exception)
                {
                    if (transaction.GetDbTransaction().Connection != null)
                    {
                        await transaction.RollbackAsync(cancellationToken);
                    }
                    if (IsQuizHistoryReference(exception) || IsQuizHistoryReference(exception.InnerException))
                    {
                        throw new ConflictException("Questions or answers used by quiz results or live sessions cannot be removed.");
                    }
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
                // Capture events before SaveChanges detaches deleted entities.
                // Keep them pending until the save succeeds.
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
            var domainEvents = new List<IDomainEvent>();
            foreach (var entity in entities)
            {
                foreach (var domainEvent in entity.GetDomainEvents())
                {
                    // SaveCoreAsync has populated identity keys before events are dispatched.
                    if (domainEvent is IDomainEventWithGeneratedId pending)
                    {
                        if (entity is not Entity<int> { Id: > 0 } saved)
                        {
                            throw new InvalidOperationException("A generated ID is required before dispatching the domain event.");
                        }

                        domainEvents.Add(pending.WithGeneratedId(saved.Id));
                    }
                    else
                    {
                        domainEvents.Add(domainEvent);
                    }
                }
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

        private static bool IsQuizHistoryReference(Exception? exception) =>
            exception is PostgresException
            {
                SqlState: PostgresErrorCodes.ForeignKeyViolation,
                ConstraintName: "fk_result_answers_questions_question_id_quiz_id"
                    or "fk_result_answers_answers_answer_id_question_id"
                    or "fk_quiz_session_answers_questions_question_id_quiz_id"
                    or "fk_quiz_session_answers_answers_answer_id_question_id",
            };
    }
}
