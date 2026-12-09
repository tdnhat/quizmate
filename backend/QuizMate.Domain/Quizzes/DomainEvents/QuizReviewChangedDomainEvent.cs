using QuizMate.Domain.Common;

namespace QuizMate.Domain.Quizzes.DomainEvents
{
    /// <summary>The ratings of <paramref name="QuizId"/> changed: a review was submitted, re-rated or deleted.</summary>
    public sealed record QuizReviewChangedDomainEvent(int QuizId) : IDomainEvent;
}
