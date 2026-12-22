using QuizMate.Application.Abstractions;
using QuizMate.Contracts.AiChat.Requests;
using QuizMate.Contracts.AiChat.Responses;
using QuizMate.Contracts.Common;

namespace QuizMate.Application.AiChat.Queries.AiConversations;

internal interface IAiConversationQueryService : IFeatureService
{
    Task<PagingResult<AiConversationSummaryResponse>> ListAsync(
        ListAiConversationsRequest request,
        CancellationToken cancellationToken);

    Task<AiConversationDetailsResponse> GetByIdAsync(
        int conversationId,
        CancellationToken cancellationToken);
}
