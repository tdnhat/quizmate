using QuizMate.Domain.Common;

namespace QuizMate.Domain.Results.DomainEvents
{
    /// <summary>Raised when a solo result is graded. Carries QuizId and UserId because Result.Id is generated on insert.</summary>
    public sealed record ResultSubmittedDomainEvent(int QuizId, int UserId) : IDomainEvent;
}
