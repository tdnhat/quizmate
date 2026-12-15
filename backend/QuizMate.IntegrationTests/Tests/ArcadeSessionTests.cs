using QuizMate.Domain.Arcade.Entities;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.IntegrationTests.Tests;

public sealed class ArcadeSessionTests
{
    private static readonly DateTime Now = new(2026, 12, 14, 0, 0, 0, DateTimeKind.Utc);

    private static ArcadeChallenge Challenge(string code, ArcadeGame game = ArcadeGame.Recall,
        int revision = 1, int topic = 1, bool approved = true)
    {
        var content = game switch
        {
            ArcadeGame.Build => new ArcadeContent("Make 12", ["3", "×", "4"], 3, [],
                [[0, 1, 2], [2, 1, 0]], "3 × 4 = 4 × 3."),
            ArcadeGame.Repair => new ArcadeContent("Correct a sum", ["2", "4"], 2,
                ["1 + 1 = 2", "2 + 2 = 3"], [[1, 1]], "Two pairs make four."),
            _ => new ArcadeContent("Which number is even?", ["2", "3", "5"], 1, [], [[0]], "2 divides evenly by 2.")
        };
        var challenge = ArcadeChallenge.Create(topic, code, revision, game, content);
        if (approved) challenge.Approve();
        return challenge;
    }

    private static ArcadeSession Review(ArcadeGame game = ArcadeGame.Recall) =>
        ArcadeSession.Start(5, 1, true, [Challenge("one", game)], new HashSet<string> { "one" },
            new Dictionary<string, DateTime>(), Now);

    [Theory]
    [InlineData("treasure-island", "02")]
    [InlineData("treasure-island", "100")]
    [InlineData("treasure-island", "3")]
    [InlineData("treasure-island", "x")]
    [InlineData("unknown", "2")]
    public void RejectsInvalidIslandContent(string scene, string choice)
    {
        var content = new ArcadeContent("Pick one", [choice, "3", "5", "7"], 1, [], [[0]], "Reason", scene);
        Assert.Throws<BadRequestException>(() => ArcadeChallenge.Create(1, "one", 1, ArcadeGame.Odd, content));
    }

    [Fact]
    public void PracticeUsesLatestApprovedRevisionAndOnlyEligibleTopics()
    {
        var pool = Enumerable.Range(0, 8).Select(i =>
            Challenge(i.ToString(), i % 2 == 0 ? ArcadeGame.Recall : ArcadeGame.Odd)).ToList();
        pool.Add(Challenge("0", revision: 2));
        pool.Add(Challenge("0", revision: 3, approved: false));
        pool.Add(Challenge("outside", topic: 2));
        var session = ArcadeSession.Start(5, 1, false, pool, new HashSet<string> { "7" },
            new Dictionary<string, DateTime>(), Now);
        Assert.Equal("7", session.Turns[0].Challenge.Code);
        Assert.Equal(8, session.Turns.Select(i => i.Challenge.Code).Distinct().Count());
        Assert.All(session.Turns, item => Assert.Equal(1, item.Challenge.TopicId));
        Assert.Equal(2, session.Turns.Single(i => i.Challenge.Code == "0").Challenge.Revision);
        Assert.Throws<ConflictException>(() => session.Check(1, Guid.NewGuid(), [0], Now));
        Assert.Throws<ConflictException>(() => session.Finish(Now));
    }

    [Fact]
    public void RetryPreservesFirstAttemptAndReplayCannotReopenReview()
    {
        var run = Review();
        var review = ArcadeChallengeProgress.Create(5, 1, "one");
        var key = Guid.NewGuid();
        var first = run.Check(0, key, [1], Now);
        review.Record(run, 0);
        Assert.True(review.NeedsReview);
        Assert.Throws<ConflictException>(() => run.Check(0, key, [0], Now));
        Assert.Throws<ConflictException>(() => run.Check(0, Guid.NewGuid(), [1], Now));
        run.RetryMistakes();
        Assert.False(run.Turns[0].ChoiceOrder.SequenceEqual(run.Turns[1].ChoiceOrder));
        Assert.True(run.Check(1, Guid.NewGuid(), [0], Now.AddSeconds(1)).IsCorrect);
        review.Record(run, 1);
        Assert.Throws<ConflictException>(() => run.RetryMistakes());
        run.Finish(Now.AddSeconds(2));
        Assert.Equal(new ArcadeSummary(1, 0, 1, 0), run.GetSummary());
        Assert.Same(first, run.Check(0, key, [1], Now.AddSeconds(3)));
        review.Record(run, 0);
        Assert.False(review.NeedsReview);
        Assert.False(first.IsCorrect);
    }

    [Fact]
    public void BuildAcceptsBothOrdersButRejectsTileReuse()
    {
        var run = Review(ArcadeGame.Build);
        Assert.Throws<BadRequestException>(() => run.Check(0, Guid.NewGuid(), [0, 1, 0], Now));
        Assert.True(run.Check(0, Guid.NewGuid(), [2, 1, 0], Now).IsCorrect);
        Assert.True(Review(ArcadeGame.Build).Check(0, Guid.NewGuid(), [0, 1, 2], Now).IsCorrect);
    }

    [Fact]
    public void RepairChecksBothStepAndChoiceAndAllowsDeferringReview()
    {
        var run = Review(ArcadeGame.Repair);
        Assert.Throws<BadRequestException>(() => run.Check(0, Guid.NewGuid(), [1], Now));
        Assert.False(run.Check(0, Guid.NewGuid(), [0, 1], Now).IsCorrect);
        run.Finish(Now);
        Assert.Equal(new ArcadeSummary(1, 0, 0, 1), run.GetSummary());
        Assert.Throws<ConflictException>(() => run.RetryMistakes());
        Assert.True(Review(ArcadeGame.Repair).Check(0, Guid.NewGuid(), [1, 1], Now).IsCorrect);
    }

    [Fact]
    public void OddRejectsOutOfRangeAnswersAndDoesNotOfferRetryAfterSuccess()
    {
        var run = Review(ArcadeGame.Odd);
        Assert.Throws<BadRequestException>(() => run.Check(0, Guid.NewGuid(), [-1], Now));
        Assert.True(run.Check(0, Guid.NewGuid(), [0], Now).IsCorrect);
        Assert.Throws<BadRequestException>(() => run.RetryMistakes());
    }
}
