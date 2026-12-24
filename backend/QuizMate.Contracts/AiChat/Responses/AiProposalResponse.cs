namespace QuizMate.Contracts.AiChat.Responses;

public sealed record AiProposalPayload(
    string Action,
    string? Summary,
    List<AiProposedQuestion> Questions,
    int MissingQuestionCount = 0);

public sealed record AiProposedQuestion(
    int? TargetQuestionId,
    string Text,
    string QuestionType,
    string CognitiveLevel,
    int Points,
    string? Explanation,
    List<AiProposedAnswer> Answers);

public sealed record AiProposedAnswer(
    string Text,
    bool IsCorrect,
    string? Explanation,
    string? MatchText = null,
    int? OrderIndex = null);
