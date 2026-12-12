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
            _backgroundJobManager?.Enqueue<UpdateQuizLeaderboardJob>(
                job => job.ExecuteAsync(domainEvent.QuizId, domainEvent.UserId, CancellationToken.None));
            _backgroundJobManager?.Enqueue<UpdateStudentAnalyticsFromResultJob>(
                job => job.ExecuteResultAsync(domainEvent.ResultId, domainEvent.UserId, CancellationToken.None));
            return Task.CompletedTask;
        }
    }
}
