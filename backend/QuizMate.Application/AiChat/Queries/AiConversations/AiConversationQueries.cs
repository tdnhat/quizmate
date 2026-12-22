using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.AiChat.Requests;
using QuizMate.Contracts.AiChat.Responses;
using QuizMate.Contracts.Common;

namespace QuizMate.Application.AiChat.Queries.AiConversations;

public sealed record ListAiConversationsQuery(ListAiConversationsRequest Request)
    : IQuery<PagingResult<AiConversationSummaryResponse>>;

internal sealed class ListAiConversationsQueryHandler
    : IQueryHandler<ListAiConversationsQuery, PagingResult<AiConversationSummaryResponse>>
{
    private readonly IAiConversationQueryService _aiConversationQueryService;

    public ListAiConversationsQueryHandler(IAiConversationQueryService aiConversationQueryService)
    {
        _aiConversationQueryService = aiConversationQueryService;
    }

    public Task<PagingResult<AiConversationSummaryResponse>> HandleAsync(
        ListAiConversationsQuery query,
        CancellationToken cancellationToken) =>
        _aiConversationQueryService.ListAsync(query.Request, cancellationToken);
}

public sealed record GetAiConversationByIdQuery(int ConversationId)
    : IQuery<AiConversationDetailsResponse>;

internal sealed class GetAiConversationByIdQueryHandler
    : IQueryHandler<GetAiConversationByIdQuery, AiConversationDetailsResponse>
{
    private readonly IAiConversationQueryService _aiConversationQueryService;

    public GetAiConversationByIdQueryHandler(IAiConversationQueryService aiConversationQueryService)
    {
        _aiConversationQueryService = aiConversationQueryService;
    }

    public Task<AiConversationDetailsResponse> HandleAsync(
        GetAiConversationByIdQuery query,
        CancellationToken cancellationToken) =>
        _aiConversationQueryService.GetByIdAsync(query.ConversationId, cancellationToken);
}
