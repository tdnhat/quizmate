using QuizMate.Domain.Common;

namespace QuizMate.Domain.Results.DomainEvents
{
    public sealed record ResultSubmittedDomainEvent(int QuizId, int UserId) : IDomainEvent;
}
