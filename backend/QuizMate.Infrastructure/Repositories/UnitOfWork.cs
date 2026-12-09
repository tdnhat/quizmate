using Microsoft.EntityFrameworkCore;
using Npgsql;
using QuizMate.Infrastructure.Data;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Interfaces;
using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Repositories;
namespace QuizMate.Infrastructure.Repositories
{
    public class UnitOfWork : IUnitOfWork
    {
        /// <summary>Unique indexes whose name starts with this prefix enforce a business rule (see QuizReviewConfiguration).</summary>
        private const string BusinessRuleUniqueIndexPrefix = "ux_";

        /// <summary>Rounds of save and dispatch before a chain of domain events counts as a cycle.</summary>
        private const int MaxDomainEventRounds = 5;

        private readonly ApplicationDbContext _context;
        private readonly IDomainEventDispatcher _domainEventDispatcher;
        public IQuizRepository QuizRepository { get; private set; }
        public IResultRepository ResultRepository { get; private set; }
        public ICategoryRepository CategoryRepository { get; private set; }

        public IQuizSessionRepository QuizSessionRepository { get; private set; }
        public ISavedQuizRepository SavedQuizRepository { get; private set; }

        public UnitOfWork(ApplicationDbContext context, IDomainEventDispatcher domainEventDispatcher)
        {
            _context = context;
            _domainEventDispatcher = domainEventDispatcher;
            QuizRepository = new QuizRepository(context);
            ResultRepository = new ResultRepository(context);
            CategoryRepository = new CategoryRepository(context);
            QuizSessionRepository = new QuizSessionRepository(context);
            SavedQuizRepository = new SavedQuizRepository(context);
        }

        /// <summary>
        /// Saves the changes. When tracked entities raised domain events, saves and publishes them in one transaction,
        /// then saves what the handlers changed, so the change and its reactions commit or roll back together.
        /// </summary>
        public async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            if (!HasDomainEvents())
            {
                return await SaveAsync(cancellationToken);
            }

            return await ExecuteTransactionAsync(SaveAndPublishDomainEventsAsync, cancellationToken);
        }

        private async Task<int> SaveAndPublishDomainEventsAsync(CancellationToken cancellationToken)
        {
            var saved = 0;
            for (var round = 0; ; round++)
            {
                var domainEvents = TakeDomainEvents();
                saved += await SaveAsync(cancellationToken);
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
            _context.ChangeTracker.Entries<Entity>().Any(entry => entry.Entity.GetDomainEvents().Count > 0);

        private List<IDomainEvent> TakeDomainEvents()
        {
            var entities = _context.ChangeTracker.Entries<Entity>()
                .Select(entry => entry.Entity)
                .Where(entity => entity.GetDomainEvents().Count > 0)
                .ToList();
            var domainEvents = entities.SelectMany(entity => entity.GetDomainEvents()).ToList();
            entities.ForEach(entity => entity.ClearDomainEvents());
            return domainEvents;
        }

        private async Task<int> SaveAsync(CancellationToken cancellationToken)
        {
            try
            {
                return await _context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException ex) when (ex.InnerException is PostgresException
            {
                SqlState: PostgresErrorCodes.UniqueViolation,
                ConstraintName: ApplicationDbContext.UniqueSessionAnswerIndex,
            })
            {
                throw new ConflictException("You have already answered this question");
            }
            catch (DbUpdateException ex) when (ex.InnerException is PostgresException
            {
                SqlState: PostgresErrorCodes.UniqueViolation,
            } violation && violation.ConstraintName?.StartsWith(BusinessRuleUniqueIndexPrefix, StringComparison.Ordinal) == true)
            {
                throw new ConflictException("The change conflicts with an existing record.");
            }
        }

        public async Task ExecuteTransactionAsync(Func<CancellationToken, Task> action, CancellationToken cancellationToken = default)
        {
            await ExecuteTransactionAsync(async ct =>
            {
                await action(ct);
                return true;
            }, cancellationToken);
        }

        public async Task<T> ExecuteTransactionAsync<T>(Func<CancellationToken, Task<T>> action, CancellationToken cancellationToken = default)
        {
            if (_context.Database.CurrentTransaction != null)
            {
                // Already inside a transaction: let the outer call commit or roll back
                return await action(cancellationToken);
            }

            await using var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);
            var result = await action(cancellationToken);
            await SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return result;
        }

        public void Dispose()
        {
            _context.Dispose();
        }
    }
}
