using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Analytics.Jobs;
using QuizMate.Application.Leaderboards.Jobs;
using QuizMate.Domain.Results.DomainEvents;

namespace QuizMate.Application.DomainEventHandlers
{
    internal sealed class ResultSubmittedDomainEventHandler : IDomainEventHandler<ResultSubmittedDomainEvent>
    {
        private readonly IBackgroundJobManager? _backgroundJobManager;

        public ResultSubmittedDomainEventHandler(IBackgroundJobManager? backgroundJobManager = null)
        {
            _backgroundJobManager = backgroundJobManager;
        }

        public Task HandleAsync(ResultSubmittedDomainEvent domainEvent, CancellationToken cancellationToken)
        {
            var result = domainEvent.Result;
            _backgroundJobManager?.Enqueue<UpdateQuizLeaderboardJob>(
                job => job.ExecuteAsync(result.QuizId, result.UserId, CancellationToken.None));
            _backgroundJobManager?.Enqueue<UpdateStudentAnalyticsFromResultJob>(
                job => job.ExecuteResultAsync(result.Id, result.UserId, CancellationToken.None));
            return Task.CompletedTask;
        }
    }
}
