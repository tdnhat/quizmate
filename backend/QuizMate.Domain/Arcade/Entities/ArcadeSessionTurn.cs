using QuizMate.Domain.Common;

namespace QuizMate.Domain.Arcade.Entities;

public class ArcadeSessionTurn : Entity
{
    protected ArcadeSessionTurn() { }

    public int SessionId { get; private set; }
    public int ChallengeId { get; private set; }
    public virtual ArcadeChallenge Challenge { get; protected set; } = null!;
    public int Position { get; private set; }
    public bool IsRetry { get; private set; }
    public int[] ChoiceOrder { get; private set; } = [];
    public virtual ArcadeSessionAnswer? Answer { get; protected set; }

    internal static ArcadeSessionTurn Create(int position, ArcadeChallenge challenge, int[]? previous = null)
    {
        var order = Enumerable.Range(0, challenge.Content.Choices.Length).ToArray();
        Random.Shared.Shuffle(order);
        if (previous != null && previous.SequenceEqual(order)) Array.Reverse(order);
        return new ArcadeSessionTurn
        {
            Position = position, Challenge = challenge, ChallengeId = challenge.Id,
            IsRetry = previous != null, ChoiceOrder = order
        };
    }

    internal ArcadeSessionAnswer Submit(Guid requestId, int[] answer, DateTime now) =>
        Answer = ArcadeSessionAnswer.Create(requestId, answer, Challenge.Grade(answer), now);
}
