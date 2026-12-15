using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Publishing
{
    public interface IQuizPublishExecutor : IBackgroundJobService
    {
        /// <param name="revalidate">False only when the caller validated this same draft version moments ago.</param>
        Task<QuizPublishResponse> RunAsync(int trackingId
            , bool throwOnFailure
            , CancellationToken cancellationToken
            , bool revalidate = true);
    }
}
