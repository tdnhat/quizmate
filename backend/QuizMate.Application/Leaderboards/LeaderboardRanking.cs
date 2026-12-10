using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Leaderboards
{
    /// <summary>Packs accuracy ratio and time taken into one Redis sorted-set score.</summary>
    public static class LeaderboardRanking
    {
        public const int RatioScale = 10_000;
        public const double TimeBucketSize = 1e8;
        public const int MaxTimeTakenSeconds = 99_999_999;

        public static double ComputeScore(int score, int maxScore, int timeTaken)
        {
            var ratio = maxScore > 0 ? Math.Clamp((double)score / maxScore, 0d, 1d) : 0d;
            var scaledRatio = Math.Round(ratio * RatioScale, MidpointRounding.AwayFromZero);
            var clampedTime = Math.Clamp(timeTaken, 0, MaxTimeTakenSeconds);
            return scaledRatio * TimeBucketSize + (MaxTimeTakenSeconds - clampedTime);
        }

        public static double ComputeScore(BestQuizResult result) =>
            ComputeScore(result.Score, result.MaxScore, result.TimeTaken);
    }
}
