using QuizMate.Domain.Common;

namespace QuizMate.Application.Abstractions.Messaging
{
    /// <summary>Runs inside the transaction that saved the event source. Throwing rolls back the write.</summary>
    public interface IDomainEventHandler<in TEvent> where TEvent : IDomainEvent
    {
        Task HandleAsync(TEvent domainEvent, CancellationToken cancellationToken);
    }
}
