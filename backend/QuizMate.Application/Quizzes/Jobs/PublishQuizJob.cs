using Hangfire;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Quizzes.Publishing;

namespace QuizMate.Application.Quizzes.Jobs
{
    public sealed class PublishQuizJob : BaseJob
    {
        private readonly IQuizPublishExecutor _quizPublishExecutor;

        public PublishQuizJob(IQuizPublishExecutor quizPublishExecutor)
        {
            _quizPublishExecutor = quizPublishExecutor;
        }

        // A retry could publish a draft the author has since changed; the author publishes again instead.
        [AutomaticRetry(Attempts = 0)]
        public Task ExecuteAsync(int trackingId, CancellationToken cancellationToken) =>
            _quizPublishExecutor.RunAsync(trackingId, throwOnFailure: false, cancellationToken);
    }
}
