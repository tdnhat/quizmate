using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.DomainEvents;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.DomainEventHandlers
{
    /// <summary>Keeps <see cref="Quiz.Rating"/>, which quiz lists sort by, equal to the mean of the quiz's review ratings.</summary>
    internal sealed class QuizReviewChangedDomainEventHandler(
        IQuizRepository quizRepository,
        IQuizReviewRepository quizReviewRepository) : IDomainEventHandler<QuizReviewChangedDomainEvent>
    {
        public async Task HandleAsync(QuizReviewChangedDomainEvent domainEvent, CancellationToken cancellationToken)
        {
            // Lock the quiz before reading the average: a concurrent review of the same quiz commits first,
            // so this average includes it and neither request overwrites the other's rating.
            var quiz = await quizRepository.LockForUpdateAsync(domainEvent.QuizId, cancellationToken)
                ?? throw NotFoundException.For(nameof(Quiz), domainEvent.QuizId);

            var averageRating = await quizReviewRepository.GetAverageRatingAsync(domainEvent.QuizId, cancellationToken);
            quiz.UpdateRating(averageRating ?? 0);
        }
    }
}
