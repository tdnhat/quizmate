using Hangfire;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Quizzes.Publishing;

namespace QuizMate.Application.Quizzes.Jobs
{
    /// <summary>Publishes drafts too large to clone during the request. The outcome is tracked, never retried.</summary>
    public sealed class PublishQuizJob : BaseJob
    {
        private readonly IQuizPublisher _publisher;

        public PublishQuizJob(IQuizPublisher publisher)
        {
            _publisher = publisher;
        }

        // A retry could publish a draft the author has since changed; the author publishes again instead.
        [AutomaticRetry(Attempts = 0)]
        public Task ExecuteAsync(int trackingId, CancellationToken cancellationToken) =>
            _publisher.RunAsync(trackingId, throwOnFailure: false, cancellationToken);
    }
}
