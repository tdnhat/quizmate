using QuizMate.Application.Abstractions;

namespace QuizMate.Application.Analytics.Commands.Analytics
{
    internal interface IAnalyticsCommandService : IFeatureService
    {
        Task MarkWeeklyDigestAsReadAsync(int digestId, CancellationToken cancellationToken);
    }
}
