using QuizMate.Domain.Common;

namespace QuizMate.Application.Abstractions.Messaging
{
    public interface IDomainEventHandler<in TEvent> where TEvent : IDomainEvent
    {
        Task HandleAsync(TEvent domainEvent, CancellationToken cancellationToken);
    }
}
