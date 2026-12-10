using QuizMate.Application.Abstractions.Jobs;

namespace QuizMate.Application.Analytics.Jobs
{
    public interface IStudentAnalyticsUpdater : IBackgroundJobService
    {
        Task UpdateFromLatestResultAsync(int quizId, int userId, CancellationToken cancellationToken);

        Task UpdateFromSessionAsync(int quizSessionId, CancellationToken cancellationToken);

        Task GenerateWeeklyDigestsAsync(CancellationToken cancellationToken);
    }
}
