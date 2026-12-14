using QuizMate.Domain.Common;

namespace QuizMate.Domain.Arcade.Entities;

public class ArcadeSessionAnswer : Entity
{
    protected ArcadeSessionAnswer() { }

    public int TurnId { get; private set; }
    public Guid RequestId { get; private set; }
    public int[] Answer { get; private set; } = [];
    public bool IsCorrect { get; private set; }
    public DateTime AnsweredAt { get; private set; }

    internal static ArcadeSessionAnswer Create(Guid requestId, int[] answer, bool correct, DateTime now) =>
        new() { RequestId = requestId, Answer = [.. answer], IsCorrect = correct, AnsweredAt = now };
}
