using QuizMate.Application.Abstractions.Jobs;

namespace QuizMate.Application.Leaderboards
{
    public interface IQuizLeaderboardManager : IBackgroundJobService
    {
        Task<bool> TryRebuildAsync(int quizId, bool onlyIfMissing, CancellationToken cancellationToken);

        Task<bool> EnsurePopulatedAsync(int quizId, CancellationToken cancellationToken);
    }
}
