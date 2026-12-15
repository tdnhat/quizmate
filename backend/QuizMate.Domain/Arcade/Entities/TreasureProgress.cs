using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Arcade.Entities;

public sealed record TreasureRun(int Level, int Stage, int[] Misses, int[]? Solved = null);
public sealed record TreasureState(int[] Stars, int[][] Coins, TreasureRun? Run, bool Ended);

public class TreasureProgress : EntityBase
{
    protected TreasureProgress() { }
    public TreasureProgress(int studentId) => StudentId = studentId;
    public int StudentId { get; private set; }
    public int Version { get; private set; }
    public TreasureState State { get; private set; } = null!;

    public void Save(int expectedVersion, TreasureState state)
    {
        if (Version != expectedVersion)
            throw new ConflictException("Treasure progress changed on another device.");

        if (state.Stars is not { Length: 5 } || state.Coins is not { Length: 5 })
            throw new BadRequestException("Invalid island count.");

        for (var i = 0; i < 5; i++)
        {
            var stars = state.Stars[i];
            var coins = state.Coins[i];
            if (stars is not (0 or 1 or 3 or 5 or 7)
                || coins is null || coins.Length > 3 || coins.Any(c => c is < 0 or > 2)
                || coins.Distinct().Count() != coins.Length
                || ((stars & 2) != 0 && coins.Length != 3)
                || (i > 0 && state.Stars[i - 1] == 0 && (stars != 0 || coins.Length != 0)))
                throw new BadRequestException("Invalid island achievements.");
        }

        if ((state.Ended && state.Stars[4] == 0)
            || (state.Run is { } run && (run.Level is < 0 or > 4 || run.Stage is < 0 or > 3
                || (run.Level > 0 && state.Stars[run.Level - 1] == 0)
                || (run.Solved is { } solved && (run.Level != 0 || solved.Length != run.Stage
                    || solved.Any(i => i is < 0 or > 2) || solved.Distinct().Count() != solved.Length))
                || run.Misses is not { Length: 3 } || run.Misses.Any(n => n < 0))))
            throw new BadRequestException("Invalid island checkpoint.");

        State = state;
        Version++;
    }
}
