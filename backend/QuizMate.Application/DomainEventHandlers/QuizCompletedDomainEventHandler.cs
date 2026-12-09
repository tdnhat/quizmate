using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.Results.DomainEvents;

namespace QuizMate.Application.DomainEventHandlers
{
    /// <summary>Counts completions atomically in the result transaction, including concurrent submissions.</summary>
    internal sealed class QuizCompletedDomainEventHandler : IDomainEventHandler<QuizCompletedDomainEvent>
    {
        private readonly IQuizRepository _quizRepository;

        public QuizCompletedDomainEventHandler(IQuizRepository quizRepository)
        {
            _quizRepository = quizRepository;
        }

        public async Task HandleAsync(QuizCompletedDomainEvent domainEvent, CancellationToken cancellationToken)
        {
            if (await _quizRepository.IncrementCompletionsAsync(domainEvent.QuizId, cancellationToken) == 0)
            {
                throw NotFoundException.For(nameof(Quiz), domainEvent.QuizId);
            }
        }
    }
}
