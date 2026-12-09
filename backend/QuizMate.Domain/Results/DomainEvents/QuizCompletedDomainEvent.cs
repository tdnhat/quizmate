using QuizMate.Domain.Common;

namespace QuizMate.Domain.Results.DomainEvents
{
    public sealed record QuizCompletedDomainEvent(int QuizId) : IDomainEvent;
}
