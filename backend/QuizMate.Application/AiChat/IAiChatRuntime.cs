namespace QuizMate.Application.AiChat;

public interface IAiChatRuntime
{
    bool IsEnabled { get; }

    string ActiveProvider { get; }

    int MaxHistoryMessages { get; }

    int MaxReaskAttempts { get; }

    IAsyncEnumerable<AiChatStreamChunk> StreamCompletionAsync(
        IReadOnlyList<AiChatTurn> messages,
        AiChatCompletionOptions? options = null,
        CancellationToken cancellationToken = default);

    Task<AiChatStructuredResult<T>> GenerateStructuredAsync<T>(
        IReadOnlyList<AiChatTurn> messages,
        AiChatCompletionOptions? options = null,
        CancellationToken cancellationToken = default);
}
