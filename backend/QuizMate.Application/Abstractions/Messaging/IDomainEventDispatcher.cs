using QuizMate.Domain.Common;

namespace QuizMate.Application.Abstractions.Messaging
{
    public interface IDomainEventDispatcher
    {
        Task DispatchAsync(IDomainEvent domainEvent, CancellationToken cancellationToken);
    }
}
