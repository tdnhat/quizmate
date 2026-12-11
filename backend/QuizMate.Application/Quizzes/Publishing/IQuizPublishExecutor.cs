using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Publishing
{
    public interface IQuizPublishExecutor : IBackgroundJobService
    {
        Task<QuizPublishResponse> RunAsync(int trackingId, bool throwOnFailure, CancellationToken cancellationToken);
    }
}
