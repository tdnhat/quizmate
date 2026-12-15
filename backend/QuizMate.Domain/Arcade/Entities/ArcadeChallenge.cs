using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Arcade.Entities;

public sealed record ArcadeContent(string Prompt, string[] Choices, int Slots, string[] Steps,
    int[][] Accepted, string Explanation, string? Scene = null);

public class ArcadeChallenge : Entity, IAggregateRoot
{
    protected ArcadeChallenge() { }

    public int TopicId { get; private set; }
    public string Code { get; private set; } = string.Empty;
    public int Revision { get; private set; }
    public ArcadeGame Game { get; private set; }
    public bool IsApproved { get; private set; }
    public ArcadeContent Content { get; private set; } = null!;

    public static ArcadeChallenge Create(int topicId, string code, int revision, ArcadeGame game, ArcadeContent content)
    {
        if (topicId <= 0 || string.IsNullOrWhiteSpace(code) || revision <= 0 || !Enum.IsDefined(game)
            || content is null || string.IsNullOrWhiteSpace(content.Prompt)
            || string.IsNullOrWhiteSpace(content.Explanation) || content.Choices is not { Length: >= 2 }
            || content.Choices.Any(string.IsNullOrWhiteSpace) || content.Steps is null
            || content.Accepted is not { Length: > 0 })
            throw new BadRequestException("Invalid Arcade challenge.");

        if (game == ArcadeGame.Repair
            ? content.Slots != 2 || content.Steps.Length < 2 || content.Steps.Any(string.IsNullOrWhiteSpace)
            : content.Steps.Length != 0 || content.Slots < 1 || content.Slots > content.Choices.Length)
            throw new BadRequestException("Invalid challenge layout.");

        if ((game == ArcadeGame.Odd && (content.Slots != 1 || content.Accepted.Length != 1))
            || (game == ArcadeGame.Build && content.Slots < 2)
            || content.Accepted.Any(key => !ValidAnswer(game, content, key)))
            throw new BadRequestException("Invalid challenge solution.");

        if (content.Scene is not null && (content.Scene != "treasure-island"
            || game is not (ArcadeGame.Odd or ArcadeGame.Build)
            || content.Choices.Length != 4 || content.Choices.Distinct().Count() != 4
            || content.Choices.Any(value => value.Length > 2 || value[0] == '0'
                || !value.All(char.IsAsciiDigit))))
            throw new BadRequestException("Treasure Island requires four distinct numbers from 1 to 99 and an odd or build challenge.");

        return new ArcadeChallenge
        {
            TopicId = topicId, Code = code.Trim(), Revision = revision, Game = game,
            Content = content with
            {
                Choices = [.. content.Choices], Steps = [.. content.Steps],
                Accepted = content.Accepted.Select(key => key.ToArray()).ToArray()
            }
        };
    }

    public void Approve() => IsApproved = true;

    internal bool Grade(int[] answer)
    {
        if (!ValidAnswer(Game, Content, answer))
            throw new BadRequestException("Invalid challenge answer.");

        return Content.Accepted.Any(key => key.SequenceEqual(answer));
    }

    private static bool ValidAnswer(ArcadeGame game, ArcadeContent content, int[] answer)
    {
        if (answer is null || answer.Length != content.Slots) return false;
        if (game == ArcadeGame.Repair)
            return (uint)answer[0] < content.Steps.Length && (uint)answer[1] < content.Choices.Length;

        return answer.All(index => (uint)index < content.Choices.Length)
            && answer.Distinct().Count() == answer.Length;
    }
}
