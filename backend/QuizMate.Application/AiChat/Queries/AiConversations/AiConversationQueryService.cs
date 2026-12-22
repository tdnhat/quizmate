using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Common;
using QuizMate.Contracts.AiChat.Requests;
using QuizMate.Contracts.AiChat.Responses;
using QuizMate.Contracts.Common;
using QuizMate.Domain.AiChat.Repositories;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.AiChat.Queries.AiConversations;

internal sealed class AiConversationQueryService : IAiConversationQueryService
{
    private readonly IAiConversationRepository _aiConversationRepo;
    private readonly ICurrentUser _currentUser;

    public AiConversationQueryService(
        IAiConversationRepository aiConversationRepo,
        ICurrentUser currentUser)
    {
        _aiConversationRepo = aiConversationRepo;
        _currentUser = currentUser;
    }

    public async Task<PagingResult<AiConversationSummaryResponse>> ListAsync(
        ListAiConversationsRequest request,
        CancellationToken cancellationToken)
    {
        var query = _aiConversationRepo
            .GetQueryByUser(_currentUser.Id)
            .AsNoTracking();

        if (!request.IncludeArchived)
        {
            query = query.Where(conversation => !conversation.IsArchived);
        }

        if (!string.IsNullOrWhiteSpace(request.Mode))
        {
            var mode = EnumValues.Parse<AiConversationMode>(request.Mode, "Conversation mode");
            query = query.Where(conversation => conversation.Mode == mode);
        }

        if (request.QuizId is int quizId)
        {
            query = query.Where(conversation => conversation.QuizId == quizId);
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(conversation => conversation.UpdatedAt ?? conversation.CreatedAt)
            .ThenByDescending(conversation => conversation.Id)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .Select(conversation => new AiConversationSummaryResponse(
                conversation.Id,
                conversation.Mode.ToString(),
                conversation.Title,
                conversation.QuizId,
                conversation.TopicId,
                conversation.ResultId,
                conversation.MistakeEntryId,
                conversation.IsArchived,
                conversation.Messages.Count,
                conversation.CreatedAt,
                conversation.UpdatedAt))
            .ToListAsync(cancellationToken);

        return new PagingResult<AiConversationSummaryResponse>(items, totalCount, request.Page, request.PageSize);
    }

    public async Task<AiConversationDetailsResponse> GetByIdAsync(
        int conversationId,
        CancellationToken cancellationToken)
    {
        return await _aiConversationRepo
            .GetQueryByUser(_currentUser.Id)
            .AsNoTracking()
            .Where(conversation => conversation.Id == conversationId)
            .Select(conversation => new AiConversationDetailsResponse(
                conversation.Id,
                conversation.Mode.ToString(),
                conversation.Title,
                conversation.QuizId,
                conversation.TopicId,
                conversation.ResultId,
                conversation.MistakeEntryId,
                conversation.IsArchived,
                conversation.CreatedAt,
                conversation.UpdatedAt,
                conversation.Messages
                    .OrderBy(message => message.CreatedAt)
                    .ThenBy(message => message.Id)
                    .Select(message => new AiMessageResponse(
                        message.Id,
                        message.Role.ToString(),
                        message.Content,
                        message.ProposalJson,
                        message.ProposalStatus.ToString(),
                        message.InputTokens,
                        message.OutputTokens,
                        message.CreatedAt))
                    .ToList()))
            .SingleOrDefaultAsync(cancellationToken)
            ?? throw new NotFoundException($"AI conversation {conversationId} was not found.");
    }
}
