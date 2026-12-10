using QuizMate.Contracts.Leaderboards.Responses;

namespace QuizMate.Application.Leaderboards.Realtime
{
    public interface IQuizLeaderboardRealtimePusher
    {
        Task PushLeaderboardUpdatedAsync(
            int quizId,
            List<QuizLeaderboardEntryResponse> entries,
            int totalRankedUsers,
            CancellationToken cancellationToken = default);
    }
}
