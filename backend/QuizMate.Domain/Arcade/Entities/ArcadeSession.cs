using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Arcade.Entities;

public sealed record ArcadeSummary(int Total, int FirstCorrect, int Corrected, int Remaining);

public class ArcadeSession : Entity, IAggregateRoot
{
    public const int RoundSize = 8;
    protected ArcadeSession() { }

    public int StudentId { get; private set; }
    public int TopicId { get; private set; }
    public bool IsReview { get; private set; }
    public DateTime StartedAt { get; private set; }
    public DateTime? FinishedAt { get; private set; }
    public virtual List<ArcadeSessionTurn> Turns { get; protected set; } = [];

    public static ArcadeSession Start(int studentId, int topicId, bool review, IEnumerable<ArcadeChallenge> available,
        IReadOnlySet<string> due, IReadOnlyDictionary<string, DateTime> lastPlayed, DateTime now)
    {
        var pool = available.Where(c => c.IsApproved && c.TopicId == topicId)
            .GroupBy(c => c.Code).Select(group => group.MaxBy(c => c.Revision)!)
            .OrderBy(c => lastPlayed.GetValueOrDefault(c.Code))
            .ThenBy(c => c.Code, StringComparer.Ordinal).ToList();
        var missed = pool.Where(c => due.Contains(c.Code)).ToList();
        if (review && missed.Count == 0)
            throw new BadRequestException("No challenges to review.");
        if (!review && (pool.Count < RoundSize || pool.Select(c => c.Game).Distinct().Count() < 2))
            throw new BadRequestException("Not enough activities for practice.");

        var queue = review ? missed.Take(RoundSize).ToList()
            : missed.Take(3).Concat(pool.Where(c => !due.Contains(c.Code)))
                .Concat(missed.Skip(3)).Take(RoundSize).ToList();
        if (!review && queue.All(c => c.Game == queue[0].Game))
            queue[^1] = pool.First(c => c.Game != queue[0].Game);

        var run = new ArcadeSession { StudentId = studentId, TopicId = topicId, IsReview = review, StartedAt = now };
        while (queue.Count > 0)
        {
            var previous = run.Turns.LastOrDefault()?.Challenge.Game;
            var next = queue.FirstOrDefault(c => c.Game != previous) ?? queue[0];
            run.Turns.Add(ArcadeSessionTurn.Create(run.Turns.Count, next));
            queue.Remove(next);
        }
        return run;
    }

    // Position identifies the turn even when the challenge appears again in the retry round.
    public ArcadeSessionAnswer Check(int position, Guid requestId, int[] answer, DateTime now)
    {
        if (requestId == Guid.Empty || answer is null) throw new BadRequestException("Missing answer or request ID.");
        var existing = Turns.SingleOrDefault(i => i.Answer?.RequestId == requestId);
        if (existing?.Answer is { } saved)
        {
            if (existing.Position != position || !saved.Answer.SequenceEqual(answer))
                throw new ConflictException("Request ID was used for another answer.");
            return saved;
        }

        var current = Turns.Where(i => i.Answer == null).MinBy(i => i.Position);
        if (FinishedAt != null || current == null || current.Position != position)
            throw new ConflictException("This turn is no longer active.");
        return current.Submit(requestId, answer, now);
    }

    public void RetryMistakes()
    {
        if (FinishedAt != null || Turns.Any(i => i.Answer == null || i.IsRetry))
            throw new ConflictException("Retry is unavailable.");

        var missed = Turns.Where(i => !i.Answer!.IsCorrect).OrderBy(i => i.Position).ToList();
        if (missed.Count == 0) throw new BadRequestException("No mistakes to retry.");
        foreach (var item in missed)
            Turns.Add(ArcadeSessionTurn.Create(Turns.Count, item.Challenge, item.ChoiceOrder));
    }

    public void Finish(DateTime now)
    {
        if (Turns.Any(i => i.Answer == null))
            throw new ConflictException("Complete the current round first.");
        FinishedAt ??= now;
    }

    public ArcadeSummary GetSummary()
    {
        if (FinishedAt == null) throw new ConflictException("Finish practice before reviewing the session.");
        var total = Turns.Count(i => !i.IsRetry);
        var correct = Turns.Count(i => !i.IsRetry && i.Answer!.IsCorrect);
        var corrected = Turns.Count(i => i.IsRetry && i.Answer!.IsCorrect);
        return new ArcadeSummary(total, correct, corrected, total - correct - corrected);
    }
}
