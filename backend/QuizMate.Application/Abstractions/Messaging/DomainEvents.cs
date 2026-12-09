using QuizMate.Domain.Common;

namespace QuizMate.Application.Abstractions.Messaging
{
    /// <summary>
    /// Reacts to a domain event inside the transaction that saved the change raising it. Change tracked entities and
    /// let the unit of work save them; throwing rolls the whole change back. An event can have several handlers.
    /// </summary>
    public interface IDomainEventHandler<in TEvent> where TEvent : IDomainEvent
    {
        Task HandleAsync(TEvent domainEvent, CancellationToken cancellationToken);
    }

    /// <summary>Runs every handler registered for an event. Called by the unit of work after it saves the raising entity.</summary>
    public interface IDomainEventDispatcher
    {
        Task DispatchAsync(IDomainEvent domainEvent, CancellationToken cancellationToken);
    }
}
