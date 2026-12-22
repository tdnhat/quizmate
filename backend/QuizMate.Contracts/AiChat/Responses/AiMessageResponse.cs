namespace QuizMate.Contracts.AiChat.Responses;

public sealed record AiMessageResponse(
    int Id,
    string Role,
    string Content,
    string? ProposalJson,
    string ProposalStatus,
    int? InputTokens,
    int? OutputTokens,
    DateTime CreatedAt);
