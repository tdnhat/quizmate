namespace QuizMate.Contracts.Arcade;

public sealed record StartArcadeRequest(int TopicId, bool Review);
public sealed record CheckArcadeRequest(int Position, Guid RequestId, int[] Answer);
public sealed record ImportArcadeRequest(int TopicId, ArcadeContentRequest[] Challenges);
public sealed record ArcadeContentRequest(string Code, int Revision, string Game, string Prompt,
    string[] Choices, int Slots, string[] Steps, int[][] Accepted, string Explanation, string? Scene = null);
public sealed record ArcadeTopicResponse(int Id, string Name, string Subject, string Grade,
    int ChallengeCount, int ReviewCount, DateTime? LastPlayedAt, int? ActiveSessionId);
public sealed record ArcadeChoiceResponse(int Id, string Text);
public sealed record ArcadeFeedbackResponse(int Position, int[] Answer, bool Correct, int[] Solution, string Explanation);
public sealed record ArcadeItemResponse(int Position, bool IsRetry, string Game, string Prompt,
    int Slots, string[] Steps, ArcadeChoiceResponse[] Choices, ArcadeFeedbackResponse? Feedback, string? Scene = null);
public sealed record ArcadeSessionResponse(int Id, int TopicId, bool Review, DateTime StartedAt,
    DateTime? FinishedAt, ArcadeItemResponse[] Items);
public sealed record ArcadeSummaryResponse(int Id, int TopicId, DateTime FinishedAt, int Total,
    int FirstCorrect, int Corrected, int Remaining, ArcadeItemResponse[] Mistakes, int[] CorrectedPositions);
public sealed record ArcadeHistoryResponse(int Id, int TopicId, DateTime FinishedAt, int Total, int FirstCorrect, int Corrected);

public sealed record TreasureCheckpoint(int Level, int Stage, int[] Misses, int[]? Solved = null);
public sealed record TreasureProgressDto(int Version, int[] Stars, int[][] Coins, TreasureCheckpoint? Run, bool Ended);
