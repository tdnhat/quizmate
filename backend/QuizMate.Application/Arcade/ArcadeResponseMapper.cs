using QuizMate.Contracts.Arcade;
using QuizMate.Domain.Arcade.Entities;

namespace QuizMate.Application.Arcade
{
    internal static class ArcadeResponseMapper
    {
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
}
