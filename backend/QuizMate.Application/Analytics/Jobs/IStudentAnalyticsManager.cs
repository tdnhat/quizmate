using QuizMate.Application.Abstractions.Jobs;

namespace QuizMate.Application.Analytics.Jobs
{
    public interface IStudentAnalyticsManager : IBackgroundJobService
    {
        Task UpdateThroughResultAsync(int resultId, int userId, CancellationToken cancellationToken);

        Task UpdateFromSessionAsync(int quizSessionId, CancellationToken cancellationToken);

        Task GenerateWeeklyDigestsAsync(CancellationToken cancellationToken);
    }
}
