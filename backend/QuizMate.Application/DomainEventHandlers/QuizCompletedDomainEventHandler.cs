using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.Results.DomainEvents;

namespace QuizMate.Application.DomainEventHandlers
{
    /// <summary>
    /// Counts the attempt in <see cref="Quiz.Completions"/>. The increment is one SQL update in the result's
    /// transaction, so concurrent submissions never lose a count (ADR 0004).
    /// </summary>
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
