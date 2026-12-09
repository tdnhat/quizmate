using QuizMate.Domain.Entities;
using QuizMate.Domain.Events;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Quizzes
{
    internal sealed class QuizCompletedHandler
    {
        private readonly IQuizRepository _quizRepository;

        public QuizCompletedHandler(IQuizRepository quizRepository)
        {
            _quizRepository = quizRepository;
        }

        public async Task HandleAsync(QuizCompleted completed, CancellationToken cancellationToken)
        {
            if (await _quizRepository.IncrementCompletionsAsync(completed.QuizId, cancellationToken) == 0)
            {
                throw NotFoundException.For(nameof(Quiz), completed.QuizId);
            }
        }
    }
}
