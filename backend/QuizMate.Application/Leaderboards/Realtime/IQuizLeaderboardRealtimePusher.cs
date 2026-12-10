using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Contracts.Leaderboards.Responses;

namespace QuizMate.Application.Leaderboards.Realtime
{
    public interface IQuizLeaderboardRealtimePusher : IRealtimePusher
    {
        Task PushLeaderboardUpdatedAsync(
            int quizId,
            List<QuizLeaderboardEntryResponse> entries,
            int totalRankedUsers,
            CancellationToken cancellationToken = default);
    }
}
