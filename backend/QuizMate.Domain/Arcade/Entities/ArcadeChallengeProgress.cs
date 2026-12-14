using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Arcade.Entities;

// One row per learner, topic and logical challenge, across published revisions.
public class ArcadeChallengeProgress : Entity, IAggregateRoot
{
    protected ArcadeChallengeProgress() { }

    public int StudentId { get; private set; }
    public int TopicId { get; private set; }
    public string ChallengeCode { get; private set; } = string.Empty;
    public bool NeedsReview { get; private set; }
    public DateTime LastPlayedAt { get; private set; }

    public static ArcadeChallengeProgress Create(int studentId, int topicId, string code) =>
        new() { StudentId = studentId, TopicId = topicId, ChallengeCode = code };

    public void Record(ArcadeSession session, int position)
    {
        var item = session.Turns.SingleOrDefault(i => i.Position == position);
        if (session.StudentId != StudentId || session.TopicId != TopicId || item?.Challenge.Code != ChallengeCode
            || item?.Answer is not { } attempt)
            throw new BadRequestException("The answer does not belong to this progress record.");

        if (attempt.AnsweredAt <= LastPlayedAt) return;
        LastPlayedAt = attempt.AnsweredAt;
        NeedsReview = !attempt.IsCorrect;
    }
}
