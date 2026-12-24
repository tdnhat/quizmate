using QuizMate.Application.Abstractions;
using QuizMate.Contracts.AiChat.Requests;
using QuizMate.Domain.AiChat.Entities;

namespace QuizMate.Application.AiChat.Context;

internal interface IAiContextAssembler : IFeatureService
{
    Task<IReadOnlyList<AiChatTurn>> BuildTurnsAsync(
        AiConversation conversation,
        SendAiMessageRequest request,
        int maxHistoryMessages,
        CancellationToken cancellationToken);
}
