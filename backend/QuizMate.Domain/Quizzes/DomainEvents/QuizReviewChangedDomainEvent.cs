using QuizMate.Domain.Common;

namespace QuizMate.Domain.Quizzes.DomainEvents
{
    public sealed record QuizReviewChangedDomainEvent(int QuizId) : IDomainEvent;
}
