namespace QuizMate.Application.AiChat;

public sealed class AiChatUnavailableException : Exception
{
    public AiChatUnavailableException(string? message = null)
        : base(message ?? "AI chat service is not configured or currently unavailable.")
    {
    }
}

public sealed class AiChatProviderException : Exception
{
    public AiChatProviderException(bool timedOut = false, string? message = null, Exception? innerException = null)
        : base(message ?? (timedOut ? "AI chat request timed out." : "AI chat provider failed to complete the request."), innerException)
    {
        TimedOut = timedOut;
    }

    public bool TimedOut { get; }
}
