using QuizMate.Application.Abstractions;
using QuizMate.Contracts.AiChat.Requests;
using QuizMate.Contracts.AiChat.Responses;

namespace QuizMate.Application.AiChat.Commands.AiConversations;

internal interface IAiConversationCommandService : IFeatureService
{
    Task<AiConversationDetailsResponse> CreateAsync(CreateAiConversationRequest request, CancellationToken cancellationToken);

    Task<AiConversationSummaryResponse> RenameAsync(int conversationId, RenameAiConversationRequest request, CancellationToken cancellationToken);

    Task ArchiveAsync(int conversationId, CancellationToken cancellationToken);
}
