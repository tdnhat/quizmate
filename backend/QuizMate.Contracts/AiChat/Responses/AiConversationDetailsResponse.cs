namespace QuizMate.Contracts.AiChat.Responses;

public sealed record AiConversationDetailsResponse(
    int Id,
    string Mode,
    string Title,
    int? QuizId,
    int? TopicId,
    int? ResultId,
    int? MistakeEntryId,
    bool IsArchived,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    List<AiMessageResponse> Messages);
