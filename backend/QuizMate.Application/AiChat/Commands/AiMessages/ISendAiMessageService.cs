using QuizMate.Contracts.AiChat.Requests;

namespace QuizMate.Application.AiChat.Commands.AiMessages;

public sealed record PreparedAiMessageStream(
    int ConversationId,
    int UserId,
    int UserMessageId,
    SendAiMessageRequest Request,
    IReadOnlyList<AiChatTurn> Turns);

public interface ISendAiMessageService
{
    Task<PreparedAiMessageStream> PrepareAsync(
        int conversationId,
        SendAiMessageRequest request,
        CancellationToken cancellationToken);

    IAsyncEnumerable<AiChatStreamEvent> StreamAsync(
        PreparedAiMessageStream prepared,
        CancellationToken cancellationToken);
}
