using QuizMate.Application.Interfaces;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Events;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Quizzes
{
    internal sealed class QuizCompletedHandler(IUnitOfWork unitOfWork)
    {
        public async Task HandleAsync(QuizCompleted completed, CancellationToken cancellationToken)
        {
            if (await unitOfWork.QuizRepository.IncrementCompletionsAsync(completed.QuizId, cancellationToken) == 0)
            {
                throw NotFoundException.For(nameof(Quiz), completed.QuizId);
            }
        }
    }
}
