using QuizMate.Domain.Common;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Domain.Results.DomainEvents
{
    public sealed record ResultSubmittedDomainEvent(Result Result) : IDomainEvent;
}
