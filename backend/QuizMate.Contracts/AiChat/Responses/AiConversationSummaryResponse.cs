namespace QuizMate.Contracts.AiChat.Responses;

public sealed record AiConversationSummaryResponse(
    int Id,
    string Mode,
    string Title,
    int? QuizId,
    int? TopicId,
    int? ResultId,
    int? MistakeEntryId,
    bool IsArchived,
    int MessageCount,
    DateTime CreatedAt,
    DateTime? UpdatedAt);
