using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.DomainEvents;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.DomainEventHandlers
{
    /// <summary>Keeps <see cref="Quiz.Rating"/>, which quiz lists sort by, equal to the mean of the quiz's review ratings.</summary>
    internal sealed class QuizReviewChangedDomainEventHandler : IDomainEventHandler<QuizReviewChangedDomainEvent>
    {
        private readonly IQuizRepository _quizRepository;
        private readonly IQuizReviewRepository _quizReviewRepository;

        public QuizReviewChangedDomainEventHandler(IQuizRepository quizRepository
            , IQuizReviewRepository quizReviewRepository)
        {
            _quizRepository = quizRepository;
            _quizReviewRepository = quizReviewRepository;
        }

        public async Task HandleAsync(QuizReviewChangedDomainEvent domainEvent, CancellationToken cancellationToken)
        {
            // Lock before reading the average so it includes any reviews committed while this save waited.
            var quiz = await _quizRepository.LockForUpdateAsync(domainEvent.QuizId, cancellationToken)
                ?? throw NotFoundException.For(nameof(Quiz), domainEvent.QuizId);

            var averageRating = await _quizReviewRepository.GetAverageRatingAsync(domainEvent.QuizId, cancellationToken);
            quiz.UpdateRating(averageRating ?? 0);
        }
    }
}
