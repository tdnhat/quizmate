namespace QuizMate.Application.AiChat;

public enum AiChatTurnRole
{
    System,
    User,
    Assistant,
}

public sealed record AiChatTurn(AiChatTurnRole Role, string Content);

public sealed record AiChatCompletionOptions(
    float? Temperature = null,
    int? MaxOutputTokens = null);

public sealed record AiChatStreamChunk(
    string TextDelta,
    bool IsFinal = false,
    int? InputTokens = null,
    int? OutputTokens = null);

public sealed record AiChatStructuredResult<T>(
    T Value,
    int? InputTokens = null,
    int? OutputTokens = null);
