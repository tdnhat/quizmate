using QuizMate.Domain.Common;

namespace QuizMate.Application.Abstractions.Messaging
{
    /// <summary>The unit of work dispatches events after saving the entities that raised them.</summary>
    public interface IDomainEventDispatcher
    {
        Task DispatchAsync(IDomainEvent domainEvent, CancellationToken cancellationToken);
    }
}
