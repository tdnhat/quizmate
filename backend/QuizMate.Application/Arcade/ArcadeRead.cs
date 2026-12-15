using QuizMate.Contracts.Arcade;
using QuizMate.Domain.Arcade.Entities;
using QuizMate.Domain.Curriculum.Entities;

namespace QuizMate.Application.Arcade;

internal static class ArcadeRead
{
    internal static IQueryable<Topic> Active(this IQueryable<Topic> topics) =>
        topics.Where(t => t.IsOfficial && t.IsActive && t.Subject.IsActive
            && t.Subject.Grade.IsActive && t.Subject.Grade.Curriculum.IsActive);

    internal static ArcadeFeedbackResponse Feedback(ArcadeSessionTurn item)
    {
        var attempt = item.Answer!;
        var content = item.Challenge.Content;
        return new(item.Position, attempt.Answer, attempt.IsCorrect,
            attempt.IsCorrect ? attempt.Answer : content.Accepted[0], content.Explanation);
    }

    internal static ArcadeItemResponse Item(ArcadeSessionTurn item)
    {
        var content = item.Challenge.Content;
        return new(item.Position, item.IsRetry, item.Challenge.Game.ToString().ToLowerInvariant(),
            content.Prompt, content.Slots, content.Steps,
            item.ChoiceOrder.Select(id => new ArcadeChoiceResponse(id, content.Choices[id])).ToArray(),
            item.Answer == null ? null : Feedback(item), content.Scene);
    }
}
