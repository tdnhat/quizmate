using QuizMate.Contracts.Leaderboards.Requests;

namespace QuizMate.Application.Leaderboards.Policies
{
    public static class QuizLeaderboardDefaults
    {
        public const int BroadcastTopCount = GetQuizLeaderboardRequest.DefaultTop;
        public static readonly TimeSpan RebuildLockTtl = TimeSpan.FromSeconds(15);
        public static readonly TimeSpan LockWaitInterval = TimeSpan.FromMilliseconds(50);
        public const int LockWaitMaxAttempts = 10;
        // The hourly rebuild only repairs what the per-result job missed since the last run, so it looks back
        // one run plus a margin rather than a day, which rebuilt a busy quiz about 24 times.
        public static readonly TimeSpan RecentResultsWindow = TimeSpan.FromHours(2);

        // Nothing else refreshes a leaderboard when an exam's due date passes, so releases keep a day's
        // look-back: a few missed runs still catch them. Few quizzes match, so the cost stays small.
        public static readonly TimeSpan ReleasedExamsWindow = TimeSpan.FromHours(24);
    }
}
