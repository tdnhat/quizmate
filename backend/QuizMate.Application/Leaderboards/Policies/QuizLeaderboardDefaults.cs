using QuizMate.Contracts.Leaderboards.Requests;

namespace QuizMate.Application.Leaderboards.Policies
{
    public static class QuizLeaderboardDefaults
    {
        public const int BroadcastTopCount = GetQuizLeaderboardRequest.DefaultTop;
        public static readonly TimeSpan RebuildLockTtl = TimeSpan.FromSeconds(15);
        public static readonly TimeSpan LockWaitInterval = TimeSpan.FromMilliseconds(50);
        public const int LockWaitMaxAttempts = 10;
        public static readonly TimeSpan RecentResultsWindow = TimeSpan.FromHours(24);
    }
}
