using QuizMate.Domain.Common;

namespace QuizMate.Domain.Results.DomainEvents
{
    /// <summary>A user submitted a graded solo attempt of <paramref name="QuizId"/>.</summary>
    public sealed record QuizCompletedDomainEvent(int QuizId) : IDomainEvent;
}
