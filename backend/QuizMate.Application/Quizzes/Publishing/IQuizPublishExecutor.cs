using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Publishing
{
    /// <summary>Runs one tracked publish request, during the request or in <see cref="Jobs.PublishQuizJob"/>.</summary>
    public interface IQuizPublishExecutor : IBackgroundJobService
    {
        /// <summary>
        /// Clones the draft into a published copy, records the outcome and notifies the requesting connection.
        /// With <paramref name="throwOnFailure"/> the original error is rethrown after it is recorded.
        /// </summary>
        Task<QuizPublishResponse> RunAsync(int trackingId, bool throwOnFailure, CancellationToken cancellationToken);
    }
}
