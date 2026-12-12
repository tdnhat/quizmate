using QuizMate.Domain.Common;

namespace QuizMate.Domain.Results.DomainEvents
{
    public sealed record ResultSubmittedDomainEvent(int QuizId, int UserId, int ResultId = 0) : IDomainEventWithGeneratedId
    {
        public IDomainEvent WithGeneratedId(int id) => this with { ResultId = id };
    }
}
