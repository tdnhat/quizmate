using QuizMate.Application.Leaderboards;

namespace QuizMate.IntegrationTests.Tests;

public sealed class LeaderboardRankingTests
{
    [Fact]
    public void ComputeScore_HigherRatioBeatsHigherRawScore()
    {
        var eightyPercent = LeaderboardRanking.ComputeScore(score: 4, maxScore: 5, timeTaken: 60);
        var fiftyPercent = LeaderboardRanking.ComputeScore(score: 50, maxScore: 100, timeTaken: 10);

        Assert.True(eightyPercent > fiftyPercent);
    }

    [Fact]
    public void ComputeScore_EqualRatio_FasterAttemptRanksHigher()
    {
        var faster = LeaderboardRanking.ComputeScore(score: 3, maxScore: 4, timeTaken: 15);
        var slower = LeaderboardRanking.ComputeScore(score: 3, maxScore: 4, timeTaken: 45);

        Assert.True(faster > slower);
    }

    [Fact]
    public void ComputeScore_AdjacentBasisPointsDoNotOverlapAcrossTimeTaken()
    {
        var higherRatioSlowest = LeaderboardRanking.ComputeScore(score: 7501, maxScore: 10_000, timeTaken: LeaderboardRanking.MaxTimeTakenSeconds);
        var lowerRatioFastest = LeaderboardRanking.ComputeScore(score: 7500, maxScore: 10_000, timeTaken: 0);

        Assert.True(higherRatioSlowest > lowerRatioFastest);
    }

    [Fact]
    public void ComputeScore_ZeroMaxScoreAndNegativeTime_AreClampedSafely()
    {
        var zeroMax = LeaderboardRanking.ComputeScore(score: 0, maxScore: 0, timeTaken: -5);
        var zeroMaxFast = LeaderboardRanking.ComputeScore(score: 0, maxScore: 0, timeTaken: 0);
        var overflowTime = LeaderboardRanking.ComputeScore(score: 1, maxScore: 2, timeTaken: LeaderboardRanking.MaxTimeTakenSeconds + 500);
        var maxTime = LeaderboardRanking.ComputeScore(score: 1, maxScore: 2, timeTaken: LeaderboardRanking.MaxTimeTakenSeconds);

        Assert.Equal(zeroMaxFast, zeroMax);
        Assert.Equal(maxTime, overflowTime);
    }
}
